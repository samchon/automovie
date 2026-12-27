import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportResource,
  IAutoMovieExportSource,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieExport } from "../../../export";
import { createExportAdmission } from "../gltf/createExportAdmission";
import type { IExportCatalog } from "./IExportCatalog";
import type { ISettledExport } from "./ISettledExport";
import { compareExportOutcomes } from "./compareExportOutcomes";
import { exportError } from "./exportError";
import { inspectExportSubjects } from "./inspectExportSubjects";
import { settleExportRequest } from "./settleExportRequest";

/**
 * Pin one generation and hand its lifetime to exactly one successful result.
 *
 * What the delivery goes on without is told in the warnings. It fails where no file
 * can come of the request: a limit of the request, another revision, or nothing left
 * to write.
 */
export function admitExport(
  props: AutoMovieExport.IProps,
): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
  const errors: IAutoMovieExportError[] = [];
  const request: IAutoMovieExportRequest = structuredClone(props.request);
  let compiler: AutoMovieCompiler | undefined = new AutoMovieCompiler();
  const told: Set<string> = new Set();
  let held: IAutoMovieExportSource.IGeneration | null = null;
  let transferred: boolean = false;
  try {
    const precheck = compiler.film.admitDelivery({
      request,
      capture: null,
      resources: [],
      outcomes: [],
    });
    const { surfaceTolerance } = request;
    if (surfaceTolerance !== undefined && surfaceTolerance <= 0)
      errors.push(exportError("policy", "surfaceTolerance", surfaceTolerance, "A positive distance in metres",
        "No distance is left between the drawn surface and its source. The request goes on without this bound.",
        "State the largest distance that the picture allows."));
    tell(precheck);
    const empty: IAutoMovieExportReport = {
      request,
      capture: null,
      resources: [],
      outcomes: [],
    };
    if (!precheck.success) {
      return { success: false, value: empty, errors };
    }
    const generation: IAutoMovieExportSource.IGeneration | null = props.source.acquire(
      structuredClone(request),
      (error: IAutoMovieExportError): void => {
        errors.push(error);
      },
    );
    held = generation;
    if (generation === null) {
      if (!errors.length)
        errors.push(exportError("revision", "revision", request.revision, "An available generation",
          "The provider could not pin the requested data.", "Acquire an immutable source revision."));
      return { success: false, value: empty, errors };
    }
    const { revision, basis, metersPerUnit, captureBytes } = generation;
    const header = compiler.film.admitDelivery({
      request,
      capture: {
        revision,
        basis,
        metersPerUnit,
        captureBytes,
        production: null,
      },
      resources: [],
      outcomes: [],
    });
    tell(header);
    const outcomes: IAutoMovieExportOutcome[] = [];
    let resources: IAutoMovieExportResource[] = [];
    const catalog: IExportCatalog = {
      compiler: (): AutoMovieCompiler => (compiler ??= new AutoMovieCompiler()),
      models: new Map(),
      scenes: new Map(),
      clips: new Map(),
      resources: new Map(),
      appearances: new Map(),
    };
    const settled: ISettledExport | null = header.success
      ? settleExportRequest(request, generation, errors, catalog)
      : null;
    const clock: IAutoMovieExportSource.IProduction | null = settled &&
      settled.clock;
    let writable: boolean = settled !== null;
    if (settled !== null) {
      for (const outcome of generation.outcomes) outcomes.push(outcome);
      const inspected: ReturnType<typeof inspectExportSubjects> =
        inspectExportSubjects(settled, generation, outcomes, errors, catalog);
      resources = inspected.resources;
      writable = inspected.writable;
      outcomes.sort(compareExportOutcomes);
      const admitted = compiler.film.admitDelivery({
        request,
        capture: {
          revision,
          basis,
          metersPerUnit,
          captureBytes,
          production: clock,
        },
        resources,
        outcomes,
      });
      tell(admitted);
    }
    const report: IAutoMovieExportReport = { request, ...structuredClone({
      capture: { revision, basis, metersPerUnit, captureBytes, production: clock },
      resources,
      outcomes,
    }) };
    const pinned: boolean = generation.revision === revision;
    if (!pinned)
      errors.push(exportError("revision", "revision", revision, "An immutable generation",
        "The generation changed during capture.", "Pin the generation until release."));
    if (settled === null || !writable || !pinned)
      return { success: false, value: report, errors };
    const value: IAutoMovieExportAdmission = createExportAdmission(
      report,
      settled,
      generation,
      dispose,
      catalog,
      props.names ?? "source",
      errors,
    );
    transferred = true;
    return {
      success: true,
      value,
      ...(errors.length ? { warnings: errors } : {}),
    };
  } catch (cause) {
    try {
      dispose();
    } catch (cleanup) {
      throw new AggregateError(
        [cause, cleanup],
        "Export capture and source release both failed.",
        { cause },
      );
    }
    throw cause;
  } finally {
    if (!transferred) {
      try {
        dispose();
      } catch {
        // A normal refusal keeps the earlier findings and the cleanup diagnosis.
        errors.push(
          exportError(
            "resource",
            "source.release",
            null,
            "A nonthrowing release",
            "The provider failed to release the capture.",
            "Repair the provider's cleanup operation.",
          ),
        );
      }
    }
  }

  /** The three checks judge the same request, so each finding is told by the first one. */
  function tell(
    result: IAutoMovieResult<unknown, IAutoMovieExportError, unknown>,
  ): void {
    for (
      const error of
      [...(result.success ? [] : result.errors), ...(result.warnings ?? [])]
    ) {
      const key: string = JSON.stringify(error);
      if (told.has(key)) continue;
      told.add(key);
      errors.push(error);
    }
  }

  function dispose(): void {
    const release: IAutoMovieExportSource.IGeneration | null = held;
    held = null;
    try {
      release?.release();
    } finally {
      const session: AutoMovieCompiler | undefined = compiler;
      compiler = undefined;
      session?.close();
    }
  }
}

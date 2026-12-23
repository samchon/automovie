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
import { checkExportClock } from "./checkExportClock";
import { compareExportOutcomes } from "./compareExportOutcomes";
import { exportError } from "./exportError";
import { inspectExportSubjects } from "./inspectExportSubjects";

/** Pin one generation and hand its lifetime to exactly one successful result. */
export function admitExport(
  props: AutoMovieExport.IProps,
  errors: IAutoMovieExportError[] = [],
): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
  const request: IAutoMovieExportRequest = structuredClone(props.request);
  let compiler: AutoMovieCompiler | undefined = new AutoMovieCompiler();
  const precheck = compiler.film.admitDelivery({
    request,
    capture: null,
    resources: [],
    outcomes: [],
  });
  if (!precheck.success) errors.push(...precheck.errors);
  const empty: IAutoMovieExportReport = {
    request,
    capture: null,
    resources: [],
    outcomes: [],
  };
  if (errors.length > 0) {
    compiler.close();
    return { success: false, value: empty, errors };
  }
  const generation: IAutoMovieExportSource.IGeneration | null = props.source.acquire(
    structuredClone(request),
    (error: IAutoMovieExportError): void => {
      errors.push(error);
    },
  );
  if (generation === null) {
    compiler.close();
    return {
      success: false,
      value: empty,
      errors: errors.length ? errors : [exportError("revision", "revision", request.revision, "An available generation",
        "The provider could not pin the requested data.", "Acquire an immutable source revision.")],
    };
  }
  let held: IAutoMovieExportSource.IGeneration | null = generation;
  let transferred: boolean = false;
  try {
    const { revision, basis, metersPerUnit, captureBytes } = generation;
    const header = compiler.film.admitDelivery({
      request,
      capture: { revision, basis, metersPerUnit, captureBytes, production: null },
      resources: [],
      outcomes: [],
    });
    if (!header.success) errors.push(...header.errors);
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
    const captured: boolean = errors.length === 0;
    const clock: IAutoMovieExportSource.IProduction | null = captured
      ? checkExportClock(request, generation, errors, catalog)
      : null;
    if (captured) {
      for (const outcome of generation.outcomes) outcomes.push(outcome);
      resources =
        inspectExportSubjects(request, generation, outcomes, errors, catalog);
      outcomes.sort(compareExportOutcomes);
      const admitted = compiler.film.admitDelivery({
        request,
        capture: { revision, basis, metersPerUnit, captureBytes, production: clock },
        resources,
        outcomes,
      });
      if (!admitted.success) errors.push(...admitted.errors);
    }
    const report: IAutoMovieExportReport = { request, ...structuredClone({
      capture: { revision, basis, metersPerUnit, captureBytes, production: clock },
      resources,
      outcomes,
    }) };
    if (generation.revision !== revision)
      errors.push(exportError("revision", "revision", revision, "An immutable generation",
        "The generation changed during capture.", "Pin the generation until release."));
    if (errors.length > 0) return { success: false, value: report, errors };
    const value: IAutoMovieExportAdmission = createExportAdmission(
      report,
      generation,
      dispose,
      catalog,
      props.names ?? "source",
    );
    transferred = true;
    return { success: true, value };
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

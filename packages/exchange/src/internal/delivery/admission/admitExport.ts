import { AutoMovieCompiler, type IAutoMovieCompilerFilm } from "@automovie/compiler";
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
import type { IExportPolicy } from "./IExportPolicy";
import { checkExportClock } from "./checkExportClock";
import { checkExportPolicy } from "./checkExportPolicy";
import { checkExportRequest } from "./checkExportRequest";
import { compareExportOutcomes } from "./compareExportOutcomes";
import { exportError } from "./exportError";
import { inspectExportSubjects } from "./inspectExportSubjects";
import { prepareExportPolicy } from "./prepareExportPolicy";

/** Pin one generation and hand its lifetime to exactly one successful result. */
export function admitExport(
  props: AutoMovieExport.IProps,
  errors: IAutoMovieExportError[] = [],
): IAutoMovieResult<IAutoMovieExportAdmission, IAutoMovieExportError, IAutoMovieExportReport> {
  const request: IAutoMovieExportRequest = structuredClone(props.request);
  checkExportRequest(request, errors);
  const policy: IExportPolicy = prepareExportPolicy(request, errors);
  const empty: IAutoMovieExportReport = {
    request,
    capture: null,
    resources: [],
    outcomes: [],
  };
  if (errors.length > 0) return { success: false, value: empty, errors };
  const generation: IAutoMovieExportSource.IGeneration | null = props.source.acquire(
    structuredClone(request),
    (error: IAutoMovieExportError): void => {
      errors.push(error);
    },
  );
  if (generation === null)
    return {
      success: false,
      value: empty,
      errors: errors.length ? errors : [exportError("revision", "revision", request.revision, "An available generation",
        "The provider could not pin the requested data.", "Acquire an immutable source revision.")],
    };
  let held: IAutoMovieExportSource.IGeneration | null = generation;
  let compiler: AutoMovieCompiler | undefined;
  let transferred: boolean = false;
  try {
    const { revision, basis, metersPerUnit, captureBytes } = generation;
    if (basis !== "right-handed-y-up")
      errors.push(exportError("binding", "capture.basis", basis, "Right-handed Y-up metres",
        "The provider has not normalized the source coordinates and units.",
        "Normalize at ingestion before acquiring an export generation."));
    if (metersPerUnit !== 1)
      errors.push(exportError("binding", "capture.metersPerUnit", metersPerUnit, "One metre per unit",
        "The provider has not normalized the source units.", "Normalize units before capture."));
    if (revision !== request.revision)
      errors.push(exportError("revision", "revision", revision, "The requested revision",
        "The provider returned another generation.", "Reacquire the exact requested generation."));
    if (
      !Number.isSafeInteger(captureBytes) ||
      captureBytes < 0 ||
      captureBytes > request.limits.captureBytes
    )
      errors.push(exportError("capacity", "captureBytes", captureBytes,
        "Capture within the synchronous byte budget", "The capture size is invalid or excessive.",
        "Pin immutable inputs or reduce the selection."));
    const outcomes: IAutoMovieExportOutcome[] = [];
    let resources: IAutoMovieExportResource[] = [];
    const catalog: IExportCatalog = {
      film: (): IAutoMovieCompilerFilm => (compiler ??= new AutoMovieCompiler()).film,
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
      checkExportPolicy(policy, outcomes, errors);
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
      policy,
      catalog,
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

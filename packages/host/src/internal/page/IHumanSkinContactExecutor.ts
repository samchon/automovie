import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanSkinContactBakeContext } from "./IHumanSkinContactBakeContext";
import type { IHumanSkinContactFitInput } from "./IHumanSkinContactFitInput";
import type { IHumanSkinContactSampleRequest } from "./IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";

/**
 * Deterministic contact executor supplied by the CLI `worker_threads` pool to
 * `prepareHumanSkinArchive`, structurally matching `@automovie/human`'s
 * `IHumanContactExecutor` without creating a package dependency on `human`.
 *
 * `positions` and `normals` passed within one `runContact` session are treated
 * as immutable for the duration of that session so `fitRegions` and
 * `withBakeContext` share one packed `SharedArrayBuffer` view; all cached
 * source and shared-buffer references are released when `runContact` settles.
 */
export interface IHumanSkinContactExecutor {
  fitRegions(
    input: IHumanSkinContactFitInput,
    /** Independent caller work after dispatch and before joining the fields. */
    duringFit?: (pending?: () => boolean) => void,
  ): (IAutoMovieImplicitRegion | null)[];
  withBakeContext<T>(
    context: IHumanSkinContactBakeContext,
    run: (
      sampleWave: (
        requests: readonly IHumanSkinContactSampleRequest[],
      ) => IHumanSkinContactSampleResult[],
    ) => T,
    /** Resume independent work while the current sample wave is pending. */
    duringWave?: (pending: () => boolean) => void,
  ): T;
}

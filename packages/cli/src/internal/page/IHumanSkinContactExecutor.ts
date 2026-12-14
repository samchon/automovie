import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanSkinContactBakeContext } from "./IHumanSkinContactBakeContext";
import type { IHumanSkinContactFitInput } from "./IHumanSkinContactFitInput";
import type { IHumanSkinContactSampleRequest } from "./IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";

/**
 * Deterministic contact executor supplied by the CLI `worker_threads` pool to
 * `prepareHumanSkinArchive`, structurally matching `@automovie/human`'s
 * `IHumanContactExecutor` without creating a package dependency on `human`.
 */
export interface IHumanSkinContactExecutor {
  fitRegions(
    input: IHumanSkinContactFitInput,
  ): (IAutoMovieImplicitRegion | null)[];
  withBakeContext<T>(
    context: IHumanSkinContactBakeContext,
    run: (
      sampleWave: (
        requests: readonly IHumanSkinContactSampleRequest[],
      ) => IHumanSkinContactSampleResult[],
    ) => T,
  ): T;
}

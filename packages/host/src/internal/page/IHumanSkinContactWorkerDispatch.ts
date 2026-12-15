import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanSkinContactBakeContext } from "./IHumanSkinContactBakeContext";
import type { IHumanSkinContactFitInput } from "./IHumanSkinContactFitInput";
import type { IHumanSkinContactSampleRequest } from "./IHumanSkinContactSampleRequest";
import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";

/**
 * Worker-side handler contract exposed by an entry module's
 * `prepareHumanSkinArchive.createWorkerDispatch()` for CLI `worker_threads`.
 */
export interface IHumanSkinContactWorkerDispatch {
  fitRegions(
    input: IHumanSkinContactFitInput,
  ): (IAutoMovieImplicitRegion | null)[];
  initBake(context: IHumanSkinContactBakeContext): void;
  sampleWave(
    requests: readonly IHumanSkinContactSampleRequest[],
  ): IHumanSkinContactSampleResult[];
  clearBake(): void;
}

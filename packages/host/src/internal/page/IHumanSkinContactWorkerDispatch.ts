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
  /** Realize one detached mesh group from a structured-cloneable recipe. */
  realizePiece?(task: unknown): unknown;
  /** Invoke the optional checkpoint before each region and propagate a stop. */
  fitRegions(
    input: IHumanSkinContactFitInput,
    checkpoint?: () => void,
  ): (IAutoMovieImplicitRegion | null)[];
  initBake(context: IHumanSkinContactBakeContext): void;
  /** Invoke the optional checkpoint before each angle and propagate a stop. */
  sampleWave(
    requests: readonly IHumanSkinContactSampleRequest[],
    checkpoint?: () => void,
  ): IHumanSkinContactSampleResult[];
  /** Reset even after a partial initialization, previous reset or shutdown. */
  clearBake(): void;
}

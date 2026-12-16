import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactFitInput } from "./IHumanContactFitInput";
import type { IHumanContactSampleRequest } from "./IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";

/**
 * Pure stateful worker-side handler for self-contact preparation tasks, with
 * zero Node dependencies so `@automovie/cli`'s `worker_threads` host drives it
 * directly while browser and unit tests reuse the identical code path.
 */
export interface IHumanContactWorkerDispatch {
  /** Fit a slice of independent region tasks over shared rest arrays. */
  fitRegions(
    input: IHumanContactFitInput,
    /** Called before each region. Propagate a thrown cancellation unchanged. */
    checkpoint?: () => void,
  ): (IAutoMovieImplicitRegion | null)[];

  /** Bind one shared bake context for subsequent `sampleWave` calls. */
  initBake(context: IHumanContactBakeContext): void;

  /** Evaluate a slice of pure angle requests against the bound bake context. */
  sampleWave(
    requests: readonly IHumanContactSampleRequest[],
    /** Called before each angle. Propagate a thrown cancellation unchanged. */
    checkpoint?: () => void,
  ): IHumanContactSampleResult[];

  /** Release the current evaluator even after failed initialization or a prior reset. */
  clearBake(): void;
}

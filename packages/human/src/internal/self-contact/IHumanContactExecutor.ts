import type { IAutoMovieImplicitRegion } from "@automovie/interface";

import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactFitInput } from "./IHumanContactFitInput";
import type { IHumanContactSampleRequest } from "./IHumanContactSampleRequest";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";

/**
 * Deterministic executor for self-contact field fitting and hinge-bake sample
 * waves, backed either by synchronous in-process execution or by a host worker
 * pool with fixed-index reduction.
 */
export interface IHumanContactExecutor {
  /** Fit each independent region field and return results in task order. */
  fitRegions(
    input: IHumanContactFitInput,
    /** Independent caller work after dispatch and before joining the fields. */
    duringFit?: (pending?: () => boolean) => void,
  ): (IAutoMovieImplicitRegion | null)[];

  /**
   * Bind one immutable bake context across any worker pool for the duration of
   * `run`, evaluating each wave of angle requests in fixed input index order
   * and releasing per-bake worker state on exit.
   */
  withBakeContext<T>(
    context: IHumanContactBakeContext,
    run: (
      sampleWave: (
        requests: readonly IHumanContactSampleRequest[],
      ) => IHumanContactSampleResult[],
    ) => T,
    /** Resume independent work while the current sample wave is pending. */
    duringWave?: (pending: () => boolean) => void,
  ): T;
}

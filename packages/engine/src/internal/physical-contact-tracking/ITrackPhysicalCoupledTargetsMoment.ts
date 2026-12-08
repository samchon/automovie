import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePoses,
} from "@automovie/interface";

import type { TrackPhysicalCoupledTargetsTarget } from "./TrackPhysicalCoupledTargetsTarget";

export interface ITrackPhysicalCoupledTargetsMoment {
  /**
   * The body's sampled target for this substep.
   */
  readonly target: TrackPhysicalCoupledTargetsTarget;
  readonly step: number;
  /**
   * Native substep time, film seconds.
   */
  readonly t: number;
  /**
   * That member's balance revision.
   */
  readonly revision: number;
  /**
   * Simultaneous world poses of every scene body.
   */
  readonly scene: Readonly<Record<string, IAutoMoviePoses>>;
  readonly contacts: readonly IAutoMovieContactReceipt[];
  readonly recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;
}

import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IArcheryFlightHit } from "./IArcheryFlightHit";

/** One prepared closed-form ballistic arrow flight reader on the film clock. */
export interface IArcheryFlightTrajectory {
  /** Release instant in film seconds. */
  readonly start: number;

  /** Closing film second: impact time if struck, else release plus duration. */
  readonly end: number;

  /** Earliest impact record, or null when the arrow flies clear through `end`. */
  readonly hit: IArcheryFlightHit | null;

  /** Named instants on the film clock (`release`, and `impact` when struck). */
  readonly instants: readonly Readonly<{ label: string; time: number }>[];

  /** Sample root transform, linear velocity, angular velocity and acceleration at film second `t`. */
  at(t: number): IAutoMovieMotionFrameSample;

  /** Sample root transform only at film second `t`. */
  frame(t: number): IAutoMovieRigidTransform;
}

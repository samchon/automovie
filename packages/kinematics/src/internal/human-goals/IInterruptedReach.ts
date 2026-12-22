import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IGoalTrack } from "./IGoalTrack";

/** The reach that a redirected cut interrupts, with the unit of it that is under way. */
export interface IInterruptedReach {
  readonly track: IGoalTrack;
  /** The film second at which that unit ends. */
  readonly end: number;
  /** Where the wrist would have come by then. */
  readonly wrist: IAutoMovieRigidTransform;
}

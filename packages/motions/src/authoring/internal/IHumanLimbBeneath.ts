import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

/*
 * What a part beneath holds a limb by: a limb track, with the live input its
 * goal is held in, or a posture's own goal.
 */
export interface IHumanLimbBeneath {
  /* The limb. */
  limb: AutoMovieHumanLimb;

  /* The limb track; a posture's goal when absent. */
  track?: IAutoMovieMotionHumanPreparedLimb;

  /* The input the track's goal is held in; the world when absent. */
  input?: IAutoMovieMotionHumanPreparedInput;
}

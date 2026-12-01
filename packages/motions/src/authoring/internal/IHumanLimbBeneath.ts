import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

/*
 * A limb track a part beneath writes, and the live input its goal is held
 * in.
 */
export interface IHumanLimbBeneath {
  /* The track. */
  track: IAutoMovieMotionHumanPreparedLimb;

  /* The input its goal is held in; the world when absent. */
  input?: IAutoMovieMotionHumanPreparedInput;
}

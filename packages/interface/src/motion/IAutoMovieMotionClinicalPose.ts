import type { IAutoMovieHumanInput } from "../human";

/** An initial pose in clinical joint coordinates. */
export interface IAutoMovieMotionClinicalPose {
  readonly type: "clinical";
  readonly pose: IAutoMovieHumanInput.IPose;
}

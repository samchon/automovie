import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGuardForm } from "./IHumanGuardForm";

/** The entry pose, facing and support geometry of the forming stance. */
export interface IHumanGuardStanceState {
  /** The entry posture. */
  entry: IAutoMovieMotionHumanPosture;

  /** The action second it starts forming. */
  start: number;

  /** The action second it stands formed. */
  end: number;

  /** The stance's middle on the floor, world metres. */
  centre: IAutoMovieVector3;

  /** The root's height in the stance, metres. */
  height: number;

  /** The root's turn from the entry's heading, degrees. */
  turn: number;

  /** The neck's and the head's turn back to the line, degrees. */
  facing: number;

  /** The stance's own bounce and tuck. */
  form: IHumanGuardForm;

  /** Whether the root bounces once the stance is formed. */
  bounce: boolean;
}

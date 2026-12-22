import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanPace } from "../locomotion/IAutoMovieMotionHumanPace";
import type { IAutoMovieMotionHumanScene } from "./IAutoMovieMotionHumanScene";

/**
 * A grounded turn in place: the head leads while the feet step round to the
 * requested heading, then the gaze settles from the new heading.
 */
export interface IAutoMovieMotionHumanSceneStepTurnLook
  extends IAutoMovieMotionHumanScene.ILookCommon {
  /** Discriminator. */
  type: "stepTurn";

  /** The floor point the actor stands on, world metres. */
  at: IAutoMovieVector3;

  /** The heading to end on, degrees about +Y. */
  face: number;

  /** The turn's walking speed; the body's own preferred walk when absent. */
  pace?: IAutoMovieMotionHumanPace;
}

import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanGait } from "../locomotion/IAutoMovieMotionHumanGait";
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

  /** The turning gait; `normal` when absent. */
  pace?: IAutoMovieMotionHumanGait.WalkPace;
}

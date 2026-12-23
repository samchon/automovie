import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanPace } from "../locomotion/IAutoMovieMotionHumanPace";
import type { IAutoMovieMotionHumanScene } from "./IAutoMovieMotionHumanScene";

/**
 * A grounded turn in place: the head leads while the feet step round to the
 * requested heading, then the gaze settles from the new heading.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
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

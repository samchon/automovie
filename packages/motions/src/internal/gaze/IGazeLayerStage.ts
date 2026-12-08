import type {
  IAutoMovieMotionHumanGaze,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGazeLayerTransition } from "./IGazeLayerTransition";
import { prepareHumanGazeAim } from "./prepareHumanGazeAim";

/**
 * One request showing at an instant: its target's point, its direction from the
 * posture under the layer, the parts it recruits and how far each has turned.
 */
export interface IGazeLayerStage {
  /**
   * Where its target is at the instant, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The target's direction from the eyes on the posture under the layer,
   * degrees.
   */
  towards: IAutoMovieMotionHumanGaze.IDirectionResult;

  /**
   * The aim of the parts it recruits.
   */
  aim: ReturnType<typeof prepareHumanGazeAim>;

  /**
   * The eyes' turn.
   */
  eyes: IGazeLayerTransition;

  /**
   * The head's.
   */
  head: IGazeLayerTransition;

  /**
   * The trunk's.
   */
  trunk: IGazeLayerTransition;
}

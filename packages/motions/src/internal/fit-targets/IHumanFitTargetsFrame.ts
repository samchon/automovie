import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFitTargetsFrameAnchor } from "./IHumanFitTargetsFrameAnchor";

/**
 * An effector expressed in its goal's reference frame.
 */
export interface IHumanFitTargetsFrame {
  point: IAutoMovieVector3;
  turn: IAutoMovieQuaternion;

  /**
   * Present for a fixed or moving goal frame. Its inverse also transforms this
   * model's relative twists.
   */
  anchor?: IHumanFitTargetsFrameAnchor;
}

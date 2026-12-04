
import type {
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { pickUpPosture } from "../../../handling/internal/pickUpPosture";

/*
 * The dresser's chosen stance.
 */
export interface IOverheadStance {
  /*
   * The posture the dresser stands in at the crown.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * The adjustment step that brings it there; null standing where it entered.
   */
  stride: pickUpPosture.IStance | null;
}


import type {
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IStance as IPickUpPostureStance } from "../../pickup/pick-up-posture/IStance";

/**
 * The dresser's chosen stance.
 */
export interface IOverheadStance {
  /**
   * The posture the dresser stands in at the crown.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The adjustment step that brings it there; null standing where it entered.
   */
  stride: IPickUpPostureStance | null;
}

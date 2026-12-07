import type { QuadrupedHoofTrackTarget } from "./QuadrupedHoofTrackTarget";

/**
 * One prepared swing between two footholds.
 */
export interface IQuadrupedSwingGoalSwing {
  span: number;
  target: QuadrupedHoofTrackTarget;
  obstacleLift: number | (() => number);
  baseLift: number;
  height: number;
  fold: number;
  speed: number;
  carried: boolean;
  off: number;
  on: number;
}

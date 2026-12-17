import type { IMotionMarginRate } from "./IMotionMarginRate";
import type { IMotionMarginTravel } from "./IMotionMarginTravel";

/**
 * A signed distance to a limit that must not become negative, such as the gap
 * between two shapes, the reach a limb has left or a joint's room in its range.
 */
export type IMotionMargin<State> =
  | IMotionMarginRate<State>
  | IMotionMarginTravel<State>;

import type { IEquinePitchPivot } from "./IEquinePitchPivot";

/**
 * A planned jump.
 */
export interface IEquinePitchPlan {
  /**
   * Film second both hinds are down.
   */
  push: number;
  /**
   * Film second of final hind liftoff.
   */
  takeoff: number;
  /**
   * Film second of first fore landing.
   */
  landing: number;
  /**
   * Film second the first fore stance ends.
   */
  absorb: number;
  /**
   * The rest centre of mass.
   */
  centre: IEquinePitchPivot;
  /**
   * Nose-up angle at final hind liftoff, radians.
   */
  rise: number;
  /**
   * The flight's pitch rate, radians per second, negative nose-down.
   */
  turn: number;
  /**
   * The centre of mass's vertical velocity at final hind liftoff, metres per
   * second.
   */
  launch: number;
}

import type { IPoseProblem } from "./IPoseProblem";

/** One wanted speed over the rates of the unknowns: `least <= change * rates + drift <= most`. */
export interface ISpeedRow {
  /** The wish. */
  readonly speed: IPoseProblem.ISpeed;

  /** Least speed, in the unit of the wish. */
  readonly least: number;

  /** Greatest speed. */
  readonly most: number;

  /** Speed for one radian or metre per second of each unknown. */
  readonly change: Float64Array;

  /** Speed while no unknown moves. */
  readonly drift: number;
}

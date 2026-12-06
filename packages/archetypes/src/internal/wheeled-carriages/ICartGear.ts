import type { AutoMovieArchetypeFriction } from "../../core/AutoMovieArchetypeFriction";

/** A cart's running gear, the input of `buildCartGear`. */
export interface ICartGear {
  /** Between the wheels, centre to centre, metres. */
  track: number;

  /** The pole's length from the front axle to its end, metres. */
  pole: number;

  /** The pole's end height above the ground at rest, metres. */
  tip: number;

  /** The front axle's lock to either side, degrees. */
  lock: number;

  /** The front and rear wheels' spoke counts. */
  spokes: readonly [number, number];

  /** The tyres' material, where a source gives it. */
  surface?: AutoMovieArchetypeFriction.Material;
}

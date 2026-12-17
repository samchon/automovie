import type { AutoMovieModelMaterial } from "@automovie/interface";

/** A four-wheeler's running gear. */
export interface ICartGear {
  /** Between the axles, metres. */
  wheelbase: number;

  /** Between the wheels, centre to centre, metres. */
  track: number;

  /** The front and rear wheels' radii, metres. */
  radii: readonly [number, number];

  /** The front and rear wheels' spoke counts. */
  spokes: readonly [number, number];

  /** The pole's length from the front axle to its end, metres. */
  pole: number;

  /** The pole's end height above the ground at rest, metres. */
  tip: number;

  /** The front axle's lock to either side, degrees. */
  lock: number;

  /** The tyres' material, where a source gives it. */
  surface?: AutoMovieModelMaterial;
}

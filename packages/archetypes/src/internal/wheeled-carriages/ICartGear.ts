import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieModelMaterial } from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeCart.Dimension>;

/** A four-wheeler's running gear. */
export interface ICartGear {
  /** Between the axles, metres. */
  wheelbase: Measure;

  /** Between the wheels, centre to centre, metres. */
  track: Measure;

  /** The front and rear wheels' radii, metres. */
  radii: readonly [Measure, Measure];

  /** The front and rear wheels' spoke counts. */
  spokes: readonly [number, number];

  /** The pole's length from the front axle to its end, metres. */
  pole: Measure;

  /** The pole's end height above the ground at rest, metres. */
  tip: Measure;

  /** The front axle's lock to either side, degrees. */
  lock: number;

  /** The tyres' material, where a source gives it. */
  surface?: AutoMovieModelMaterial;
}

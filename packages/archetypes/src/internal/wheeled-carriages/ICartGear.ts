import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/**
 * A four-wheeler's running gear. The dimensions `noseReach` and `noseRise` state
 * what its raised pole meets of the body over it.
 */
export interface ICartGear {
  /** Between the axles, metres. */
  wheelbase: ICartGear.Measure;

  /** Between the wheels, centre to centre, metres. */
  track: ICartGear.Measure;

  /** The front and rear wheels' radii, metres. */
  radii: readonly [ICartGear.Measure, ICartGear.Measure];

  /** The front and rear wheels' spoke counts. */
  spokes: readonly [number, number];

  /** The pole's length from the front axle to its end, metres. */
  pole: ICartGear.Measure;

  /** The pole's end height above the ground at rest, metres. */
  tip: ICartGear.Measure;

  /** The front axle's lock to the left: an angle, or where a wheel stops. */
  lock: ICartGear.Measure | Bind<IAutoMovieModelJointTravel.IEnd>;

  /** The front axle's lock to the right, where an asymmetric stop is mirrored. */
  reverseLock?: ICartGear.Measure | Bind<IAutoMovieModelJointTravel.IEnd>;

  /** The tyres' material, where a source gives it. */
  surface?: AutoMovieModelMaterial;
}
export namespace ICartGear {
  /** A length or an angle, stated or taken from the carrier's dimensions. */
  export type Measure = Bind<number>;
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;

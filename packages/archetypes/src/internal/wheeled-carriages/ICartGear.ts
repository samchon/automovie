import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, AutoMovieArchetypeCart.Dimension>;
type Measure = Bind<number>;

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

  /** The front axle's lock to either side: an angle, or where a wheel stops. */
  lock: Measure | Bind<IAutoMovieModelJointTravel.IEnd>;

  /** What the raised pole meets of the body over it. */
  body: {
    /** The body's lowest height ahead of the front axle, metres. */
    height: Measure;

    /** How far it reaches ahead of the front axle, metres. */
    ahead: Measure;
  };

  /** The tyres' material, where a source gives it. */
  surface?: AutoMovieModelMaterial;
}

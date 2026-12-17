import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A part as a solid in the model: its weight share, centre, axes and central
 * inertia per unit mass.
 */
export interface IPlacedArchetypeSolid {
  /** Optional destination for the rounded mass in kilograms. */
  entry: [string, number] | undefined;

  /**
   * Explicit share or volume times relative density.
   */
  share: number;

  /**
   * Centroid in the model's space, metres.
   */
  centre: IAutoMovieVector3;

  /** Private principal-to-model rotation for deferred axes. Omission means identity. */
  readonly rotation?: IAutoMovieQuaternion;

  /** Eager axes for live inputs. A prepared plan supplies its own ordered bases. */
  readonly axes?: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

  /**
   * Central moments about those axes per unit mass, square metres.
   */
  unit: IAutoMovieVector3;
}

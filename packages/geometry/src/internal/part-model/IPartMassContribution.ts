import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One resolved physical mass contribution prior to link and model aggregation. */
export interface IPartMassContribution {
  /** Compiled part identifier owning this contribution. */
  readonly partId: string;

  /** Owning link identifier. */
  readonly link: string;

  /** Positive resolved mass in kilograms. */
  readonly mass: number;

  /** Center of mass in model rest coordinates. */
  readonly centerOfMass: IAutoMovieVector3;

  /** Principal moments of inertia in kg*m^2 about `centerOfMass` in its principal frame. */
  readonly inertia: IAutoMovieVector3;

  /** Orientation of the principal axes in model rest coordinates. */
  readonly inertiaRotation: IAutoMovieTransform["rotation"];

  /** Source declaration path for diagnostics. */
  readonly path: readonly (string | number)[];
}

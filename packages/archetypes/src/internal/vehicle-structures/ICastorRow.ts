import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/**
 * One castor under a carrier: a wheel in a fork that trails behind the pin it
 * turns about.
 *
 * @template D The family's dimensions.
 * @template Id The model's joint ids.
 */
export interface ICastorRow<D extends string, Id extends string> {
  /** What its parts are called by: `castor-<id>`, `fork-<id>-left`, `crown-<id>`. */
  id: string;

  /** Where its upright pin stands across the carrier, metres. */
  x: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Where its upright pin stands along the carrier, metres. */
  z: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The underside of the carrier its crown is fixed to, above the floor, metres. */
  under: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The wheel's radius, metres. */
  radius: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The wheel's width over its tread, metres. */
  width: IAutoMovieModelDeclaration.IBind<number, D>;

  /** How far the wheel's axle lies behind the pin, metres. */
  trail: IAutoMovieModelDeclaration.IBind<number, D>;

  /**
   * Thickness of a fork leg, metres. Half of it is left open between the wheel and
   * the fork, beside the wheel and over it.
   */
  leg: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The end the wheel trails toward at rest, `-1` for the back. */
  toward: 1 | -1;

  /** The joint its fork turns about, or `null` for a fork that is fixed. */
  swivel: Id | null;

  /** The joint its wheel rolls about. */
  roll: Id;

  /** Its look and what each part is made of, relative to the model's other parts. */
  finish: {
    tread: { color: string; density?: number; surface?: AutoMovieModelMaterial };
    fork: { color: string; density?: number };
  };
}

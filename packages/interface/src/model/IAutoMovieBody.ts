import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieBodyContact } from "./IAutoMovieBodyContact";
import type { IAutoMovieBodyDrag } from "./IAutoMovieBodyDrag";

/**
 * Mass and contact properties in the model's local frame.
 *
 * An absent body leaves mass unknown. A present body can leave its centre
 * unspecified for a geometric estimate. A physical response requires the
 * mass and contact data used by its law.
 */
export interface IAutoMovieBody {
  /**
   * Mass in kilograms, strictly positive.
   *
   * @exclusiveMinimum 0
   */
  mass: number;

  /**
   * Center of mass in the model's local frame, in metres, or `null` to derive
   * it from geometry as the volume-weighted centroid of the primitive parts at
   * uniform density. Declare it when mass is unevenly distributed.
   */
  centerOfMass: IAutoMovieVector3 | null;

  /**
   * Static Coulomb friction coefficient, dimensionless, from `0`
   * (frictionless) up; rubber on a dry road exceeds `1`. Absent when no source
   * measured the contact pair.
   *
   * @minimum 0
   */
  friction?: number;

  /**
   * Kinetic Coulomb friction coefficient, dimensionless, from `0` up, no
   * greater than `friction`; present only with it. Absent when no measured pair
   * gives it.
   *
   * @minimum 0
   */
  kineticFriction?: number;

  /**
   * Declared normal coefficient of restitution, `0` (inelastic) to `1`
   * (elastic). Absent when unmeasured or unauthored; absence is unknown, not
   * zero. Requesting a collision response or rebound requires a declaration.
   */
  restitution?: number;

  /**
   * Air drag on the body in flight: its coefficient and the reference area it
   * is stated against. Absent when unmeasured; the flight then reads no drag
   * from the body.
   */
  drag?: IAutoMovieBodyDrag;

  /**
   * How the body ends a flight against what it strikes: how deep it sticks, how
   * it rolls on, how much speed it loses passing through.
   */
  contact?: IAutoMovieBodyContact;
}

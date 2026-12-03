import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * Data contracts of static support: an entity's centre of mass over its link
 * bodies and the polygon its planted effectors support it on.
 *
 * `AutoMovieEngineMotionSupport` reads them. The margin of the centre's ground
 * projection inside the support polygon is the static stability margin of
 * McGhee and Frank (1968).
 */
export namespace IAutoMovieMotionSupport {
  /** A point mass, or the total of several. */
  export interface IMass {
    /** Mass, kilograms; positive. */
    mass: number;

    /** Its centre, world metres. */
    centre: IAutoMovieVector3;
  }

  /** Point masses placed, or their total at its centre. */
  export interface ISuccess<Value> {
    /** The discriminator. */
    success: true;

    /** The world point masses, or the total mass at its centre. */
    value: Value;
  }

  /** Masses or a centre that cannot be formed. */
  export interface IFailure {
    /** The discriminator. */
    success: false;

    /** Which condition the bodies break. */
    reason: string;
  }
}

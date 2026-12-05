/*
 * The solve of a body borne on others, the solver behind
 * `AutoMovieMotionHumanBearing.couple`: the key pose that rests the borne body
 * on the bearer, the contacts read on both key bodies, the bearing shares and
 * the capacity, in one record. The caller supplies the key and the grips; this
 * solver holds no table of named carries.
 */

/**
 * The role names of the coupling.
 */
export interface IHumanCarriedCouplingCoupleRoles {
  /**
   * The first bearer's role name.
   */
  readonly BEARER: string;

  /**
   * The borne person's role name.
   */
  readonly BORNE: string;

  /**
   * The floor's role name, for a borne region resting on it.
   */
  readonly GROUND: string;

  /**
   * The optional second helper's role name.
   */
  readonly SECOND: string;
}

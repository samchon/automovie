import type { IAutoMovieMotionSlot } from "./IAutoMovieMotionSlot";

/**
 * A holder moving an entity's root through claimed sites: a horse led or a dog
 * walked on a slack line, a cart, a pram or a wheelbarrow pushed by rigid
 * handles.
 *
 * The holder is planned first, and the entity's course is derived from the
 * holder's planned path; a lead whose entity is also the holder's leader is
 * refused as a lead cycle.
 */
export type IAutoMovieMotionLead =
  | IAutoMovieMotionLead.ISlack
  | IAutoMovieMotionLead.IRigid;

/** The variants of {@link IAutoMovieMotionLead}. */
export namespace IAutoMovieMotionLead {
  /**
   * A line from the holder's hand to the entity's site. The entity keeps
   * station `distance` metres behind the hand along the hand's own path, and
   * the line hangs as a catenary of `length`, taut when its chord reaches that
   * length.
   */
  export interface ISlack {
    /** The variant. */
    type: "slack";

    /** The hand's claim on the line's held run (role `lead`). */
    claim: IAutoMovieMotionSlot.IClaim;

    /** The line's length from hand to site, metres, positive. */
    length: number;

    /** The station kept behind the hand along its path, metres, positive. */
    distance: number;
  }

  /**
   * Handles fixed to the entity. Their midpoint is carried with the holder's
   * hands and the root heads along its velocity, rolling without slip; a
   * castor-wheeled entity trails by the tractrix of `trail`, and `pitch` names
   * a revolute joint set from the handles' height, as a wheelbarrow tips about
   * its axle.
   */
  export interface IRigid {
    /** The variant. */
    type: "rigid";

    /**
     * The hands' claims on the handles (role `grip`, custody `entity`), at
     * least one.
     */
    claims: IAutoMovieMotionSlot.IClaim[];

    /** The castor trail, metres, positive; a fixed axle when absent. */
    trail?: number;

    /** The link whose revolute joint the handles' height sets; none when absent. */
    pitch?: string;
  }
}

import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionLeadRigid } from "../profile/IAutoMovieMotionLeadRigid";
import type { IAutoMovieMotionLeadSlack } from "./IAutoMovieMotionLeadSlack";

/**
 * A holder moving an entity's root through claimed sites: a horse led or a dog
 * walked on a slack line, a cart, a pram or a wheelbarrow pushed by rigid
 * handles.
 *
 * The holder is planned first, and the entity's trajectory is derived from the
 * holder's planned path; a lead whose entity is also the holder's leader is
 * refused as a lead cycle.
 */
export type IAutoMovieMotionLead =
  | IAutoMovieMotionLeadSlack
  | IAutoMovieMotionLeadRigid;

/** The variants of {@link IAutoMovieMotionLead}. */
export namespace IAutoMovieMotionLead {
  /**
   * What the station-keeping kernel reads
   * (`AutoMovieCoreMotionLead.prepare`): the holder's path in film seconds
   * and how far behind it the led root keeps.
   */
  export interface IStation {
    /**
     * The holder's point (the hand on the line, or the handles' midpoint) at a
     * film second, world metres; a pure function of the second.
     */
    path(t: number): IAutoMovieVector3;

    /**
     * The distance kept behind the holder along its own path, metres, at least
     * 0: the line's run for a slack lead, 0 for rigid handles.
     *
     * @minimum 0
     */
    distance: number;

    /** The film second the lead starts; the path is read from it. */
    start: number;

    /** The film second it ends, after `from`. */
    end: number;
  }

  /** The led entity's root along the holder's path. */
  export interface IStationed {
    /**
     * The led root at a film second: on the holder's path `distance` metres of
     * path behind the holder, heading along the path there.
     *
     * @param t Film seconds; held at `from` before and at `to` after.
     * @returns The root's position on the path and its heading, world.
     */
    root(t: number): IAutoMovieRigidTransform;
  }
}

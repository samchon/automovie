import type { IAutoMovieJointClearanceBounds } from "./IAutoMovieJointClearanceBounds";
import type { IAutoMovieJointClearanceExact } from "./IAutoMovieJointClearanceExact";

/**
 * Where the travel of one joint of a placed model meets one placed thing.
 *
 * There is one for each joint and thing that meet. It refuses nothing, because a
 * production may never move the joint that far. Compare
 * {@link IAutoMovieJointClearanceExact.blockedAt} with the travel that is played, then
 * move the thing or limit the travel.
 *
 * It is exact where the leaf hangs from the frame of its model and turns about a
 * vertical world axis or slides along a horizontal one. Any other leaf, such as one
 * that hangs from another leaf, is judged by boxes. So is a built solid that is no box,
 * such as a mass of many corners.
 */
export type IAutoMovieJointClearance =
  | IAutoMovieJointClearanceExact
  | IAutoMovieJointClearanceBounds;
export namespace IAutoMovieJointClearance {
  /** What meets. */
  export interface IBase {
    /** The placement whose joint moves. */
    placement: string;

    /** The joint of its model. */
    joint: string;

    /**
     * The placement that the leaf on the joint meets: a placed thing, or a solid that
     * the place builds, such as a wall. The walls that hold the leaf do not count, nor
     * does what only touches its foot or its head.
     */
    node: string;
  }
}

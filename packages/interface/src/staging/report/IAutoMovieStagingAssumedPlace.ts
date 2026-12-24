import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";

/**
 * The place at which a relation holds its frames, which nobody stated.
 *
 * It is reported where a direction of the relation is `kept` or `rested` and only a
 * movement or a pose tells its value. A place of contact that is taken over from a base is
 * one.
 */
export interface IAutoMovieStagingAssumedPlace {
  /** The variant. */
  readonly type: "place";

  /**
   * What it was taken from.
   *
   * - `base`: the base that moves one of the frames there.
   * - `start`: the state in which the staging begins.
   * - `pose`: the pose that the other statements gave.
   */
  readonly from: "base" | "start" | "pose";

  /** Frame `b` of the relation in its frame `a`. */
  readonly place: IAutoMovieRigidTransform;
}

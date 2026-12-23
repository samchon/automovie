import type { IAutoMovieResolvedBones } from "../../../pose/IAutoMovieResolvedBones";

/**
 * The contracts of a performer's hold on a prop.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanPerformanceHold {
  /**
   * A prop's world frame at a film second.
   * The performer reading the prop and their
   * own bones, for a prop they may carry.
   */
  export interface IPropOwn {
    /**
     * Scene subject id of the performer querying the prop, which may be carried
     * by that performer.
     */
    subject: string;
    /**
     * Read the requested bone of the performer's supplied pose by its canonical
     * index. The corresponding demand was prepared before this moment.
     */
    bones: (bone: number) => IAutoMovieResolvedBones;
  }
}

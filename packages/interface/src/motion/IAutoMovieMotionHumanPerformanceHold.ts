import type { IAutoMovieResolvedBones } from "../pose/IAutoMovieResolvedBones";

/** Contracts used by HumanPerformanceHold.prop. */
export namespace IAutoMovieMotionHumanPerformanceHold {
  /**
   * A prop's world frame at a film second. Input
   * own of HumanPerformanceHold.prop. The performer reading the prop and their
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

import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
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
     * Prepare the synchronous reader of that performer's currently resolved
     * bones, at least those `requested` (every bone when absent); the returned
     * table is borrowed and must remain stable for the current query. Failures
     * propagate to hold resolution.
     */
    prepareBones: (
      requested?: readonly AutoMovieHumanoidBone[],
    ) => () => IAutoMovieResolvedBones;
  }
}

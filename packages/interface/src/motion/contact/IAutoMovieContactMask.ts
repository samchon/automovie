import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieResolvedBone } from "../../pose/IAutoMovieResolvedBone";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * Data and callback contracts shared by the ContactMask operations.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export namespace IAutoMovieContactMask {
  /**
   * A per-frame lookup entry carrying only an effector's resolved position,
   * accepted in place of a complete resolved bone.
   */
  export type IResolvedPosition = {
    /** The effector's resolved position, in the frame its stance is judged in. */
    worldPosition: IAutoMovieVector3;
  };

  /**
   * Classify each resolved effector sample as stance when its model-frame Y is
   * at or below sampled ground plus finite nonnegative tolerance. Missing
   * effectors are false; callback exceptions propagate.
   */
  export type IProps = {
    /** End-effector bone judged against the ground. */
    effector: AutoMovieHumanoidBone;

    /**
     * Per-frame actual FK position lookups; complete bone frames are also
     * accepted.
     */
    resolved: ReadonlyArray<
      readonly (IAutoMovieResolvedBone | IResolvedPosition | undefined)[]
    >;

    /** Ground height at a plan position. */
    groundAt: (x: number, z: number) => number;

    /** Contact tolerance above the ground counted as stance. */
    tolerance: number;
  };
}

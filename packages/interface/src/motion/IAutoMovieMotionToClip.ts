import type { IAutoMovieRestFrame } from "../pose/IAutoMovieRestFrame";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieSkeleton } from "../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieMotion } from "./IAutoMovieMotion";
import type { IAutoMovieMotionKeyTolerance } from "./IAutoMovieMotionKeyTolerance";

/** Data and callback contracts shared by the MotionToClip operations. */
export namespace IAutoMovieMotionToClip {
  /**
   * Bake admitted clinical motion into general node tracks at a positive sample
   * rate, default 24 Hz, with matching rig clinical tables. Full local bone
   * rotations and rigid root translation/rotation reproduce FK at bake times;
   * bone/root scale is ignored as in resolvePose, expressions are omitted, and
   * inter-sample quaternion interpolation approximates clinical easing rather
   * than preserving it exactly.
   */
  export type IProps = {
    /** The humanoid motion to lower. */
    motion: IAutoMovieMotion;

    /** The rig the motion articulates; lowered to the returned nodes. */
    skeleton: IAutoMovieSkeleton;

    /**
     * Optional per-bone clinical-axis remap, as {@link resolvePose} takes; a
     * bone's own declared axes take precedence.
     */
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

    /** Optional per-bone rest-frame remap, as {@link resolvePose} takes. */
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;

    /** Bake samples per second. Defaults to `24`. */
    sampleRate?: number;

    /**
     * Optional key-reduction bound. Absent, every track keeps every bake
     * sample.
     *
     * Given, the reference grid is the bake grid plus the motion's own keyframe
     * times inside the clip, and each track keeps only the samples its channel
     * needs. Every grid sample stays within the bound of the track's playback:
     * geodesic angle against slerp for rotations, distance against linear
     * interpolation for the root translation. Both ends and the keyframe times
     * are always kept, and tracks may then differ in their times.
     */
    tolerance?: IAutoMovieMotionKeyTolerance;

    /**
     * Node-id prefix applied to every lowered node AND every clip channel ref
     * (root and bones alike). Defaults to `""`: the bare single-actor naming. A
     * multi-actor graph (see `sceneToNodes`) passes the placement prefix (e.g.
     * `"figureA/"`) so each actor's channels drive its own subtree.
     */
    nodePrefix?: string;
  };
}

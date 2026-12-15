import type { IAutoMovieClip } from "../../../core/IAutoMovieClip";
import type { IAutoMovieRestFrame } from "../../../pose/IAutoMovieRestFrame";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieJointAxes } from "../../../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieSkeleton } from "../../../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieImportedNodeBoneMapping } from "../../retarget/IAutoMovieImportedNodeBoneMapping";
import type { IAutoMovieMotionKeyTolerance } from "../../schedule/IAutoMovieMotionKeyTolerance";

/**
 * Complete deterministic lowering input for one imported node-track clip.
 * Conversion keeps authored source key times and admits one common step, linear
 * or cubic-spline interpolation law. Linear quaternion slerp generally differs
 * from clinical-axis interpolation between retained keys; step retains interval
 * values. A cubic-spline clip also gains the keyframes its `tolerance` needs
 * between the source keys. Each mapped node needs a rotation track; only hips
 * translation is representable beside those rotations.
 */
export interface IAutoMovieImportedNodeMotionProps {
  /** Selected imported node-track take. */
  clip: IAutoMovieClip;

  /** Declared normalized skeleton describing source clinical semantics. */
  sourceSkeleton: IAutoMovieSkeleton;

  /** Explicit one-to-one node-to-bone mapping. */
  mapping: readonly IAutoMovieImportedNodeBoneMapping[];

  /** Stable id for the native clinical motion. */
  motionId: string;

  /**
   * Optional source-rig clinical axes, falling back to the canonical humanoid
   * table; a source bone's own declared axes take precedence.
   */
  sourceJointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

  /**
   * Optional source clinical rest frames, falling back to the canonical
   * humanoid table.
   */
  sourceRestFrames?: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  >;

  /**
   * Bound on how far a cubic-spline clip's lowered clinical motion may depart
   * from its source between the source keys; step and linear clips ignore it.
   *
   * At every reference sample, each mapped bone's local rotation, rest times
   * articulation, stays within `rotation` degrees of the source's glTF cubic
   * Hermite value, and the hips translation within `translation` metres.
   * Defaults to `AutoMovieCoreRomTolerance` degrees and 0.1 mm, finer than
   * every clearance and contact verdict, which read millimetres.
   */
  tolerance?: IAutoMovieMotionKeyTolerance;

  /**
   * Reference samples per second that check a cubic-spline clip's bound: every
   * source key time plus each key interval subdivided at this rate. Defaults to
   * `120`; step and linear clips ignore it.
   */
  sampleRate?: number;
}

import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * Places a two-bone limb, such as an arm, a leg or a boom, so its end meets a
 * target, in closed form.
 *
 * Use it at every sample for a limb that has a goal. For a longer chain use
 * `AutoMovieEngineMotionChain.prepareReach`. For a swivel chosen against joint limits
 * use `AutoMovieEngineHingedArmSwivel`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionTwoBone {
  /** A limb prepared for many targets. */
  export interface IJob {
    /** The mid joint's place in the root joint's frame, metres. */
    mid: IAutoMovieVector3;

    /** The end's place in the mid joint's frame, metres. */
    end: IAutoMovieVector3;

    /** The mid joint's hinge axis in its own frame, unit. */
    hinge: IAutoMovieVector3;

    /** The limb's pose before the job, which a weight below 1 blends from. */
    base: IBase;
  }

  /** The limb's articulations before the job. */
  export interface IBase {
    /** The root joint's local rotation. */
    root: IAutoMovieQuaternion;

    /** The mid joint's local rotation. */
    mid: IAutoMovieQuaternion;
  }

  /** One placement of a prepared limb. */
  export interface ITarget {
    /** The root joint's parent frame with its rest applied, world metres. */
    parent: IAutoMovieRigidTransform;

    /** The end's target, world metres. */
    target: IAutoMovieVector3;

    /** The world direction the limb bends toward, nonzero. */
    pole: IAutoMovieVector3;

    /** Degrees turned about the line from root to target; 0 when absent. */
    twist?: number;

    /** The share of full length from which reach softens; 1 when absent. */
    soften?: number;

    /** How far from the base to the solved pose, 0 to 1; 1 when absent. */
    weight?: number;
  }

  /** A placed limb. */
  export interface IPlaced {
    /** The root joint's local rotation. */
    root: IAutoMovieQuaternion;

    /** The mid joint's local rotation. */
    mid: IAutoMovieQuaternion;

    /** Whether the target lay within the softened reach at weight 1. */
    reached: boolean;

    /** Metres from the end to the target. */
    residual: number;
  }

  /** A limb ready to place. */
  export interface IPrepared {
    /** Places the limb on one target. */
    at: (target: ITarget) => IPlaced;
  }

  /** Why a limb is refused. */
  export type RefusalKind = "length" | "hinge";

  /**
   * Prepares a limb once, so each target costs one law-of-cosines solve.
   *
   * The end lands on a target within reach. A farther target is approached
   * along the same line without the limb snapping straight, as `soften` says. A
   * target along the pole keeps the base's bend side.
   *
   * Joint limits are not read: project the result with
   * `AutoMovieEngineMotionJointProjection`.
   *
   * Follows ozz-animation 744eb9d, `src/animation/runtime/ik_two_bone_job.cc`,
   * MIT.
   *
   * @param job The limb and its pose before the job.
   * @returns The limb, or a refusal: `length` (axis `mid` or `end`) for a bone
   *   of no length: give it one; `hinge` (axis `hinge`) for an axis along a
   *   bone: give one across it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    job: IJob,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionTwoBone.prepare", [job]);
  }
}

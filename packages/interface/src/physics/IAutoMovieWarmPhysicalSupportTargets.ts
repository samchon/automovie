import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieFootfallPattern } from "./IAutoMovieFootfallPattern";
import type { IAutoMoviePhysicalJoint } from "./IAutoMoviePhysicalJoint";

/**
 * Carry the previous local support correction through an authored change
 * instead of selecting a fresh straight-chain bend branch, then return its
 * support-task null space to the authored posture so unconstrained swivel or
 * patch yaw cannot accumulate across steps.
 */
export namespace IAutoMovieWarmPhysicalSupportTargets {
  /**
   * Carry the previous local support correction through an authored change
   * instead of selecting a fresh straight-chain bend branch, then return its
   * support-task null space to the authored posture so unconstrained swivel or
   * patch yaw cannot accumulate across steps. The original world endpoints,
   * root intent and ROM remain the fitting constraints.
   */
  export interface IInput {

    /** The run-owned tree's joints, parent first. */
    joints: readonly IAutoMoviePhysicalJoint[];
    /** The bones each joint carries, its child first, in the joints' order. */
    descendants: readonly (readonly string[])[];
    /** Coordinates actually owned by this support fit. */
    selected: readonly string[];
    /** Current authored placements before fitting. */
    targets: Readonly<
      Record<string, IAutoMovieRigidTransform>
    >;
    /** Authored placements at the preceding completed reference boundary. */
    before: Readonly<
      Record<string, IAutoMovieRigidTransform>
    >;
    /** The fitted reference at that same boundary. */
    previous: Readonly<
      Record<string, IAutoMovieRigidTransform>
    >;
    /** Support endpoints and witnesses defining the fit task. */
    pattern: IAutoMovieFootfallPattern;
    /** Endpoints whose floor witnesses are planted in this fit. */
    planted: readonly string[];
    /**
     * The support fit's metre residual tolerance, bounding how far returning
     * posture may move the task.
     */
    tolerance: number;
  }
}

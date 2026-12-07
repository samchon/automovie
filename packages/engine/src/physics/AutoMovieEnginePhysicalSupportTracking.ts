import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { preparePhysicalSupportTracking } from "../internal/physical-support-tracking/preparePhysicalSupportTracking";

/**
 * Support tracking: bounded forces pulling support endpoints to their goals.
 *
 * Each optional input member, absent, widens the default.
 */
export namespace AutoMovieEnginePhysicalSupportTracking {
  /**
   * Prepare a body's support tracking toward interpolated world goals.
   *
   * A limb's strength is the target's times its support strength; a limb
   * with none, owned by a recovery swing, or on an authored segment gets no
   * force. The force is `AutoMovieEnginePhysicalTracking.prepareForce`'s PD
   * law against the goal velocity `v + ω × r`, scaled by the strength, in
   * newtons. Under internal actuation it becomes joint torques, and a
   * stationary goal a floor constraint already holds yields while its goal
   * stays floor-compatible; otherwise it acts on the carrier. An overflowing
   * endpoint position throws before reaching the solver.
   *
   * @param prepared The body, its segment bodies, the substep and the floor.
   * @returns The tracking by a substep's target, goals and actuation context.
   */
  export function prepareTrack(
    prepared: AutoMovieEnginePhysicalSupportTracking.IPrepareInput,
  ): (input: AutoMovieEnginePhysicalSupportTracking.IInput) => void {
    return preparePhysicalSupportTracking(prepared);
  }

  /** What every support-tracking substep of a body shares. */
  export interface IPrepareInput {
    /** The body: its profile and support-tracking policy. */
    body: IAutoMoviePhysicalSimulationInput.IBody;

    /** The body's segment bodies, in profile segment order. */
    segments: readonly AutoMovieEngineXpbdBody[];

    /** The solver substep, seconds. */
    dt: number;

    /** Declared horizontal floor height, metres. */
    floor: number;

    /** Admitted contact tolerance, metres. */
    tolerance: number;
  }

  /** What one support-tracking substep needs. */
  export interface IInput {
    /** The admitted target: strengths and unavailable supports. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Interpolated world goals by bone, with accepted recovery offsets. */
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;

    /**
     * The limbs a recovery swing drives itself, both of a diagonal pair.
     *
     * Absent, every limb may get force.
     */
    recoveryBones?: readonly string[];

    /**
     * Joint torques by joint, N m, that internal actuation accumulates into.
     *
     * Absent, forces act on the carriers directly.
     */
    actuation?: (IAutoMovieVector3 | undefined)[];

    /** Limbs a real floor constraint holds this substep; absent, none yield. */
    constrained?: readonly string[];

    /**
     * Bones the solver owns; an authored segment gets no endpoint force.
     *
     * Absent, every bone may.
     */
    dynamic?: readonly string[];
  }
}

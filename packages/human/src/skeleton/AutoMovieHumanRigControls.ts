import type {
  AutoMovieHumanJointName,
  AutoMovieHumanPoseChannel,
  AutoMovieHumanPoseDegreeChannel,
  AutoMovieHumanPoseMillimetreChannel,
  IAutoMovieHumanAnatomicalChain,
  IAutoMovieHumanPose,
  IAutoMovieHumanPoseClamp,
  IAutoMovieHumanRigControls,
} from "@automovie/interface";

import * as implementation from "../internal/kinematics/humanRigControls";

/**
 * Typed clinical controls derived from the public pose and the canonical
 * joint/channel table.
 */
export namespace AutoMovieHumanRigControls {
  /**
   * Admit an exact canonical Human joint name from a string. Returns the input
   * spelling as the joint name. Throws for an unregistered value.
   */
  export function joint(value: string): AutoMovieHumanJointName {
    return implementation.joint(value);
  }

  /**
   * Check whether a string names a registered Human joint. Use this type guard
   * when an unknown value should return false.
   */
  export function isJoint(value: string): value is AutoMovieHumanJointName {
    return implementation.isJoint(value);
  }

  /**
   * Admit an exact Human angular pose path from a string. Returns the path in
   * clinical degrees. Use millimetreBounds for the separate jaw distances.
   * Throws for an unregistered angular path.
   */
  export function channel(value: string): AutoMovieHumanPoseDegreeChannel {
    return implementation.channel(value);
  }

  /**
   * Check whether a string names a registered angular Human pose path. The type
   * guard returns false for a jaw distance path or an unknown spelling.
   */
  export function isChannel(
    value: string,
  ): value is AutoMovieHumanPoseDegreeChannel {
    return implementation.isChannel(value);
  }

  /**
   * Read the limits of a registered angular control, in degrees. For knee
   * rotation, a supplied pose scales both endpoints by the same-side flexion
   * divided by 90 and bounded to [0, 1]. Without a pose, returns the nominal
   * interval. Throws for an unknown angular path.
   */
  export function bounds(
    path: AutoMovieHumanPoseDegreeChannel,
    pose?: IAutoMovieHumanPose,
  ): IAutoMovieHumanRigControls.IBoundsResult {
    return implementation.bounds(path, pose);
  }

  /**
   * Read the inclusive millimetre limits for a registered jaw travel path.
   * Throws for a path outside the jaw distance catalogue.
   */
  export function millimetreBounds(
    path: AutoMovieHumanPoseMillimetreChannel,
  ): IAutoMovieHumanRigControls.IMillimetreBoundsResult {
    return implementation.millimetreBounds(path);
  }

  /**
   * Read the applied value of one Human pose control in clinical degrees or jaw
   * millimetres. Supply the original pose and clamp records from the same
   * evaluation. An omitted control reads as zero. Validates every clamp record
   * and throws for an unknown path, malformed value, duplicate path or a
   * receipt inconsistent with the pose.
   */
  export function readApplied(
    pose: IAutoMovieHumanPose,
    path: AutoMovieHumanPoseChannel,
    clamped: readonly IAutoMovieHumanPoseClamp[],
  ): number {
    return implementation.readApplied(pose, path, clamped);
  }

  /**
   * Select the ordered angular paths of a named anatomical chain. Use the
   * person's own side for a sided chain. An arm stops at the forearm. A leg
   * includes hip, knee, ankle, hindfoot and midfoot. Fingers and toes have
   * individual chains. Returns a fresh list and throws for unknown, empty or
   * oversized selections.
   */
  export function chain(
    selection: IAutoMovieHumanAnatomicalChain,
  ): AutoMovieHumanPoseDegreeChannel[] {
    return implementation.chain(selection);
  }

  /**
   * Linearly blend two poses over a weight in [0, 1]. Omitted controls
   * contribute zero. Angular values interpolate their stated degrees and jaw
   * travel interpolates millimetres. Returns a fresh pose. Throws for a weight
   * outside the closed unit interval.
   */
  export function blend(
    from: IAutoMovieHumanPose,
    to: IAutoMovieHumanPose,
    weight: number,
  ): IAutoMovieHumanPose {
    return implementation.blend(from, to, weight);
  }
}

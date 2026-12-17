import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanLimits,
} from "@automovie/interface";

import type { IMotionTermBase } from "./IMotionTermBase";

/**
 * Joint values, rates or accelerations stay within bounds.
 *
 * TrajOpt's `JointPosTermInfo`, `JointVelTermInfo` and `JointAccTermInfo`. A
 * range whose ends coincide is a target, as their equality constraint is when
 * both tolerances are equal.
 */
export interface IMotionJointTerm<
  Instant extends string = string,
> extends IMotionTermBase<Instant> {
  /** Discriminator. */
  readonly type: "joint";

  /** What is bounded: degrees, degrees per second or per second squared. */
  readonly quantity: "value" | "rate" | "acceleration";

  /** The bounds, by bone. */
  readonly joints: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>
  >;
}

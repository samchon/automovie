import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * A two-segment chain pinned by its end effector: a leg (hip → knee → ankle) or
 * an arm (shoulder → elbow → hand). The plant solver is limb-agnostic: which
 * bones form the chain is the caller's rig policy, the algebra is not.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export interface IAutoMoviePlantChain {
  /** End-effector bone driven onto the pinned target (foot / hand). */
  effector: AutoMovieHumanoidBone;

  /** Chain-root segment (thigh / upper arm). */
  upper: AutoMovieHumanoidBone;

  /** Mid segment (shin / forearm). */
  lower: AutoMovieHumanoidBone;
}

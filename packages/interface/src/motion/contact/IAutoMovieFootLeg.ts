import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";

/**
 * The leg chain that plants one foot: the foot end-effector and its upper/lower
 * segments from hip to knee and knee to ankle. Bone slots must resolve on the
 * supplied skeleton; AutoMovieCoreMotionPlanting.preparePlantStanceFeet's
 * defaults come from AutoMovieCoreHumanoidLegChains.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export interface IAutoMovieFootLeg {
  /** Foot end-effector bone (the ground-contact point that is pinned). */
  foot: AutoMovieHumanoidBone;

  /** Upper leg segment (thigh): the chain root. */
  upper: AutoMovieHumanoidBone;

  /** Lower leg segment (shin). */
  lower: AutoMovieHumanoidBone;
}

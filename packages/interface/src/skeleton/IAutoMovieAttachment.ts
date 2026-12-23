import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";

/**
 * A rigid coupling of one model's root to a bone of another model, such as a
 * rider on a horse or a sword in a hand.
 *
 * `ResolveAttachment` composes the offset with forward kinematics in the
 * parent's skeleton model frame. `compileAttach` samples a follow clip; parent
 * scale is not inherited, and interpolation between baked samples is
 * approximate. This is not a dynamic fixed-joint simulation.
 *
 * @todo Waits for the engine to resolve joints by the identifiers a rig
 *   declares. Then a joint identifier, resolved to an index once, replaces the
 *   bone names here.
 */
export interface IAutoMovieAttachment {
  /**
   * The bone on the parent skeleton the child rides, such as a horse's `chest`
   * standing in for the saddle.
   */
  parentBone: AutoMovieHumanoidBone;

  /**
   * Child root offset in the parent bone's local frame; the resolver rotates
   * its translation, multiplies its rotation and copies its scale into the
   * parent-model-frame result.
   */
  offset: IAutoMovieTransform;
}

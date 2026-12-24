import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A place on the skin of any body: where a ray from the skeleton leaves the body at rest.
 *
 * The same words name the same place on another person. A place that the ray does not
 * reach is left out and named by a finding.
 */
export interface IAutoMovieHumanSkinPlace {
  /** Joint that the ray starts from, such as `head` or `leftLowerArm`. */
  joint: string;

  /** Joint towards which `along` moves the start, such as `leftHand` for a forearm; omitted, none. */
  until?: string;

  /**
   * Share of the way from `joint` to `until` at which the ray starts; omitted, 0.
   *
   * @minimum 0
   * @maximum 1
   */
  along?: number;

  /**
   * Direction of the ray in the body's frame at rest: X to the front, Y up and Z to the
   * wearer's right. Its length does not matter.
   */
  toward: IAutoMovieVector3;
}

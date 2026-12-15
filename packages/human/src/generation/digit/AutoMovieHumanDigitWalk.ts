import type {
  IAutoMovieHumanDigitWalk,
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
} from "@automovie/interface";

import { humanDigitWalkCreate } from "../../internal/digit/digit-walk/humanDigitWalkCreate";
import { humanDigitWalkDefine } from "../../internal/digit/digit-walk/humanDigitWalkDefine";

/**
 * A digit (a finger, the thumb, a toe) as one walk over its phalanges (#3049,
 * #3051): straight along each phalanx at the neutral pose, its interphalangeal
 * joints C2 turns of one axis, its tip a G2 dome, its base inside the palm or
 * the forefoot it merges onto.
 *
 * Knots stand at every joint and at every phalanx's middle, the sites a digit's
 * breadth and depth are published at or read between (the joints' breadths and
 * depths, the shafts between), the base being the digit's proximal joint (the
 * knuckle) inside its host, so the merge trims the digit's own root. Each
 * knot's breadth and depth are the caller's laws by site; the section's dorsal
 * and palmar (or plantar) edges split the depth about the bone by the caller's
 * dorsal share, and the two side edges split the breadth evenly about the bone
 * (a phalanx's cross-section is symmetric about its own median plane to the
 * precision of the published breadths, which are taken across it). A joint's
 * signed depth and half breadth define its section-box circumradius. JointTurn
 * converts that minimum axis radius and the actual angle into the engine's half
 * arclength. This bounds the named section only; changing sections along a turn
 * still require their own reach assessment. Radius and arclength are different
 * quantities.
 */
export namespace AutoMovieHumanDigitWalk {
  /**
   * Build and loft the digit.
   *
   * @param input The centres, the laws and the tip.
   * @returns The part, its loft and the diagnostics.
   */
  export function create(
    input: IAutoMovieHumanDigitWalk.IInput,
  ): IAutoMovieHumanSourceRealization {
    return humanDigitWalkCreate(input);
  }

  /** Prepare the identical original digit, without constructing its raw loft. */
  export function define(
    input: IAutoMovieHumanDigitWalk.IInput,
  ): IAutoMovieHumanSourceDefinition {
    return humanDigitWalkDefine(input);
  }
}

import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanChainRings,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { HUMAN_NEUTRAL_KNUCKLE_FINGERS } from "../../internal/rest-pose/neutral-knuckle/HUMAN_NEUTRAL_KNUCKLE_FINGERS";
import { humanNeutralKnuckleDerive } from "../../internal/rest-pose/neutral-knuckle/humanNeutralKnuckleDerive";
import { humanNeutralKnuckleLines } from "../../internal/rest-pose/neutral-knuckle/humanNeutralKnuckleLines";

/**
 * A finger's metacarpophalangeal neutral: the proximal phalanx extended along
 * the hand (Neutral-0: the extended position is the zero of every finger
 * motion), the fingers side by side at the least spread at which their skins do
 * not cross.
 *
 * Extended fingers laid parallel at the knuckles' own spacing cross wherever
 * two neighbours are together thicker than the knuckles stand apart, so, as the
 * resting arm clears the trunk, each pair of neighbours parts by the least
 * angle in the palm's plane at which their skins meet and no more: at each
 * depth of a finger's shaft the axes' gap grows by the depth times the sine of
 * the angle, and it must reach the two fingers' radii at that depth. The middle
 * finger is the hand's axis and stays on it; the index parts radially, the ring
 * and the little ulnarly, each from its neighbour nearer the middle.
 */
export namespace AutoMovieHumanNeutralKnuckle {
  /** The fingers, radial to ulnar. */
  export const FINGERS = HUMAN_NEUTRAL_KNUCKLE_FINGERS;

  /**
   * Each finger's line at neutral.
   *
   * @param body The bind skeleton.
   * @param rings The skin; the side's finger chains `finger.<side>.<name>` are
   *   read.
   * @param side Which hand.
   * @param hand The hand's world turn.
   * @param down The arm's unit direction at neutral, the middle finger's line.
   * @returns Each finger's unit direction, by the names of {@link FINGERS}.
   */
  export function lines(
    body: IAutoMovieHumanNeutralBody,
    rings: readonly IAutoMovieHumanChainRings[],
    side: "left" | "right",
    hand: AutoMovieQuaternionTuple,
    down: AutoMovieVector3Tuple,
  ): Map<string, AutoMovieVector3Tuple> {
    return humanNeutralKnuckleLines(body, rings, side, hand, down);
  }

  /**
   * Derive one finger's proximal phalanx.
   *
   * @param body The bind skeleton.
   * @param side Which hand.
   * @param finger Which finger, one of {@link FINGERS}.
   * @param hand The hand's world turn.
   * @param line The finger's unit direction at neutral, from {@link lines}.
   * @returns The proximal phalanx's world turn.
   */
  export function derive(
    body: IAutoMovieHumanNeutralBody,
    side: "left" | "right",
    finger: string,
    hand: AutoMovieQuaternionTuple,
    line: AutoMovieVector3Tuple,
  ): AutoMovieQuaternionTuple {
    return humanNeutralKnuckleDerive(body, side, finger, hand, line);
  }
}

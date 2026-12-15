import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanChainRings,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { HUMAN_NEUTRAL_THUMB_CMC_STEP } from "../../internal/rest-pose/neutral-thumb-cmc/HUMAN_NEUTRAL_THUMB_CMC_STEP";
import { humanNeutralThumbCmcDerive } from "../../internal/rest-pose/neutral-thumb-cmc/humanNeutralThumbCmcDerive";
import { humanNeutralThumbCmcLine } from "../../internal/rest-pose/neutral-thumb-cmc/humanNeutralThumbCmcLine";

/**
 * The thumb's carpometacarpal neutral: the metacarpal turned from the bind
 * toward the index metacarpal's line about the saddle joint at the trapezium,
 * as far as its skin stays out of the hand's.
 *
 * Neutral-0 measures the thumb from its adducted position, against the hand in
 * the hand's plane and in the plane square to it (DGUV F 4030), but a thumb
 * laid exactly along the index metacarpal swings its own skin through the
 * thenar and the palm. The neutral therefore takes the nearest direction to the
 * index metacarpal's at which no point of the thumb's skin past its root ring
 * (where it leaves the hand's) lies inside the hand's skin
 * (`AutoMovieHumanThumbAdduction.line`), each candidate turning the thumb's
 * bind skin rigidly about the joint. Without the two chains the thumb lies on
 * the index line.
 */
export namespace AutoMovieHumanNeutralThumbCmc {
  /**
   * Step of the share scanned from the index line back toward the bind, a
   * fraction of the whole turn.
   */
  export const STEP = HUMAN_NEUTRAL_THUMB_CMC_STEP;

  /**
   * The line the thumb lies along at neutral.
   *
   * @param body The bind skeleton.
   * @param rings The skin; the side's `thumb.<side>` and `hand.<side>.1` chains
   *   are read.
   * @param side Which hand.
   * @param hand The hand's world turn.
   * @returns The unit direction.
   */
  export function line(
    body: IAutoMovieHumanNeutralBody,
    rings: readonly IAutoMovieHumanChainRings[],
    side: "left" | "right",
    hand: AutoMovieQuaternionTuple,
  ): AutoMovieVector3Tuple {
    return humanNeutralThumbCmcLine(body, rings, side, hand);
  }

  /**
   * Derive one thumb metacarpal's neutral.
   *
   * @param body The bind skeleton.
   * @param side Which hand.
   * @param hand The hand's world turn.
   * @param along The line the thumb lies along, from {@link line}.
   * @returns The metacarpal's world turn.
   */
  export function derive(
    body: IAutoMovieHumanNeutralBody,
    side: "left" | "right",
    hand: AutoMovieQuaternionTuple,
    along: AutoMovieVector3Tuple,
  ): AutoMovieQuaternionTuple {
    return humanNeutralThumbCmcDerive(body, side, hand, along);
  }
}

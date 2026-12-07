import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { humanNeutralTurnStraighten } from "../neutral-turn/humanNeutralTurnStraighten";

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
export function humanNeutralKnuckleDerive(
  body: IAutoMovieHumanNeutralBody,
  side: "left" | "right",
  finger: string,
  hand: AutoMovieQuaternionTuple,
  line: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  return humanNeutralTurnStraighten(
    body,
    `${side}${finger}Proximal`,
    hand,
    line,
  );
}

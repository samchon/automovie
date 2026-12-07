import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanNeutralBody,
} from "@automovie/interface";

import { humanNeutralTurnStraighten } from "../neutral-turn/humanNeutralTurnStraighten";

/**
 * Derive one thumb metacarpal's neutral.
 *
 * @param body The bind skeleton.
 * @param side Which hand.
 * @param hand The hand's world turn.
 * @param along The line the thumb lies along, from {@link line}.
 * @returns The metacarpal's world turn.
 */
export function humanNeutralThumbCmcDerive(
  body: IAutoMovieHumanNeutralBody,
  side: "left" | "right",
  hand: AutoMovieQuaternionTuple,
  along: AutoMovieVector3Tuple,
): AutoMovieQuaternionTuple {
  return humanNeutralTurnStraighten(
    body,
    `${side}ThumbMetacarpal`,
    hand,
    along,
  );
}

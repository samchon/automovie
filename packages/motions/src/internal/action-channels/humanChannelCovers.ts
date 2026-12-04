import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannelClaim,
} from "@automovie/interface";

import { HUMAN_CHANNEL_TURN } from "./HUMAN_CHANNEL_TURN";
import { humanChannelDigit } from "./humanChannelDigit";
import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";

/*
 * Whether claims cover a bone's joint: they name its channel, or its digit.
 * Parameter claims: The claims.
 * Parameter bone: The bone.
 * Returns: Whether its joint is covered.
 */
export function humanChannelCovers(
  claims: readonly AutoMovieMotionHumanChannelClaim[],
  bone: AutoMovieHumanoidBone,
): boolean {
  if (claims.includes(motionHumanChannel(bone))) return true;
  if (claims.includes("trunkTurn") && HUMAN_CHANNEL_TURN.includes(bone)) return true;
  const own: AutoMovieHumanDigit | undefined = humanChannelDigit(bone);
  return own !== undefined && claims.includes(own);
}

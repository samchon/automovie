import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple, IAutoMovieHumanNeutralBody } from "@automovie/interface";
import { HUMAN_NEUTRAL_TURN_FORWARD } from "../neutral-turn/HUMAN_NEUTRAL_TURN_FORWARD";
import { humanNeutralTurnArc } from "../neutral-turn/humanNeutralTurnArc";

/**
 * The foot's world turn from the bind.
 *
 * @param body The bind skeleton.
 * @param side Which foot.
 * @returns The turn about the vertical from the bind heading to straight
 *   ahead.
 */
export function humanNeutralAnkleDerive(
  body: IAutoMovieHumanNeutralBody,
  side: "left" | "right",
): AutoMovieQuaternionTuple {
  const d: AutoMovieVector3Tuple = body.direction(`${side}Foot`);
  const heading: AutoMovieVector3Tuple = [d[0], 0, d[2]];
  if (Math.hypot(heading[0], heading[2]) <= 1e-9) return [0, 0, 0, 1];
  return humanNeutralTurnArc(
    heading,
    HUMAN_NEUTRAL_TURN_FORWARD,
  );
}

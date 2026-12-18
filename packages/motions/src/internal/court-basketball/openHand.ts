import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";
import { courtKey } from "./courtKey";

/**
 * Hold an open palm at a key, farther to its own side by the radius of the ball
 * it spans: a ball's subject, or metres.
 */
export function openHand(
  side: AutoMovieHumanSide,
  key: IBasketballGoalSpec,
  radius?: string | number,
): IAutoMovieMotionHumanEffectorGoal {
  const outward: 1 | -1 = side === "left" ? 1 : -1;
  return {
    effector: { type: "hand", side },
    target: courtKey(
      side,
      key,
      radius === undefined
        ? {}
        : typeof radius === "string"
          ? { radii: { [radius]: outward } }
          : { metres: outward * radius },
    ),
    track: "live",
  };
}

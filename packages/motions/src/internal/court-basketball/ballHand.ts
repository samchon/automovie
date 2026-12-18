import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";
import { courtKey } from "./courtKey";

/** Lay a palm on a ball whose centre is at a key. */
export function ballHand(
  side: AutoMovieHumanSide,
  ball: string,
  centre: IBasketballGoalSpec,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "proportional",
      of: courtKey(side, centre, {}),
      y: { radii: { [ball]: -1 } },
    },
    track: "live",
  };
}

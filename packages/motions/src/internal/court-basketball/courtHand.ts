import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import { armLengths } from "../throwing/releaseWrist";
import { BASKETBALL_SHOULDER_FRAME } from "./BASKETBALL_SHOULDER_FRAME";
import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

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

/** A key before the shoulders, in the palm's attitude. */
function courtKey(
  side: AutoMovieHumanSide,
  key: IBasketballGoalSpec,
  outward: IAutoMovieMotionFrameTargetProportional.IDistance,
): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: {
      type: "proportional",
      of: BASKETBALL_SHOULDER_FRAME,
      x: { ...armLengths(side === "left" ? key.x : -key.x), ...outward },
      y: armLengths(key.y),
      z: armLengths(key.z),
    },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: key.palm },
  };
}

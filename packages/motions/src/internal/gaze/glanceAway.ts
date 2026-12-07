import type { IAutoMovieMotionTarget } from "@automovie/interface";

import { GLANCE_AWAY_RANGE } from "./GLANCE_AWAY_RANGE";
import { GLANCE_EYE_SHARE } from "./GLANCE_EYE_SHARE";
import type { GlanceAversion } from "./GlanceAversion";
import { glanceAwayTurn } from "./glanceAwayTurn";

/** The point a look away turns to, in the performer's frame. */
export function glanceAway(
  eyes: number,
  direction: GlanceAversion,
  side: number,
): IAutoMovieMotionTarget {
  const [left, up]: readonly [number, number] = glanceAwayTurn(direction, side);
  return {
    kind: "point",
    at: {
      x: GLANCE_AWAY_RANGE * Math.sin(GLANCE_EYE_SHARE) * left,
      y: eyes + GLANCE_AWAY_RANGE * Math.sin(GLANCE_EYE_SHARE) * up,
      z: GLANCE_AWAY_RANGE * Math.cos(GLANCE_EYE_SHARE),
    },
    frame: "performer",
  };
}

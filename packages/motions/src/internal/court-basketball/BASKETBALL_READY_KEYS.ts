import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/**
 * Shoulder-relative ready-stance hand keys for an active off-ball court athlete.
 *
 * Both elbows stay bent with hands carried forward at waist-to-lower-chest
 * height and palms angled inward and upward so the athlete can receive a pass,
 * contest, or break into a drive without hanging in an upright attention pose
 * (FIBA WABC Level 1 pp. 90–94, triple-threat and athletic ready stance).
 */
const READY_PITCH: number = (-12.5 * Math.PI) / 180;
const READY_ROLL: number = (30 * Math.PI) / 180;

export const BASKETBALL_READY_KEYS: Readonly<
  Record<AutoMovieHumanSide, IBasketballGoalSpec>
> = {
  left: {
    x: 0.3,
    y: -0.22,
    z: 0.44,
    palm: {
      x: Math.sin(READY_PITCH) * Math.cos(READY_ROLL),
      y: -Math.sin(READY_PITCH) * Math.sin(READY_ROLL),
      z: Math.cos(READY_PITCH) * Math.sin(READY_ROLL),
      w: Math.cos(READY_PITCH) * Math.cos(READY_ROLL),
    },
  },
  right: {
    x: 0.3,
    y: -0.22,
    z: 0.44,
    palm: {
      x: Math.sin(READY_PITCH) * Math.cos(-READY_ROLL),
      y: -Math.sin(READY_PITCH) * Math.sin(-READY_ROLL),
      z: Math.cos(READY_PITCH) * Math.sin(-READY_ROLL),
      w: Math.cos(READY_PITCH) * Math.cos(-READY_ROLL),
    },
  },
};

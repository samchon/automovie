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
export const BASKETBALL_READY_KEYS: Readonly<
  Record<AutoMovieHumanSide, IBasketballGoalSpec>
> = {
  left: {
    x: 0.4,
    y: -0.24,
    z: 0.38,
    palm: {
      x: Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
      y: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      z: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      w: -Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
    },
  },
  right: {
    x: 0.4,
    y: -0.24,
    z: 0.38,
    palm: {
      x: -Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
      y: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      z: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      w: Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
    },
  },
};

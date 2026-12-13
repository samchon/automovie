import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/**
 * Shoulder-relative box-out arm keys for a wide, legal rebounding seal.
 *
 * Both forearms rise wide outside the torso with palms open and fingers up
 * so the player seals the rebounding lane without fouling and stays ready to
 * explode upward for the rebound (FIBA WABC Level 1 pp. 235–237).
 */
export const BASKETBALL_BOXOUT_KEYS: Readonly<
  Record<AutoMovieHumanSide, IBasketballGoalSpec>
> = {
  left: {
    x: 0.44,
    y: 0.02,
    z: 0.16,
    palm: {
      x: Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
      y: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      z: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      w: -Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
    },
  },
  right: {
    x: 0.44,
    y: 0.02,
    z: 0.16,
    palm: {
      x: -Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
      y: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      z: Math.cos((15 * Math.PI) / 180) * Math.SQRT1_2,
      w: Math.sin((15 * Math.PI) / 180) * Math.SQRT1_2,
    },
  },
};

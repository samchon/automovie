import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/**
 * Shoulder-relative box-out arm keys for a wide, legal rebounding seal.
 *
 * Both forearms rise wide outside the torso with palms open and fingers up
 * so the player seals the rebounding lane without fouling and stays ready to
 * explode upward for the rebound (FIBA WABC Level 1 pp. 235–237).
 */
const BOXOUT_PITCH: number = (-25 * Math.PI) / 180;
const BOXOUT_ROLL: number = (27.5 * Math.PI) / 180;

export const BASKETBALL_BOXOUT_KEYS: Readonly<
  Record<AutoMovieHumanSide, IBasketballGoalSpec>
> = {
  left: {
    x: 0.44,
    y: -0.02,
    z: 0.3,
    palm: {
      x: Math.sin(BOXOUT_PITCH) * Math.cos(BOXOUT_ROLL),
      y: -Math.sin(BOXOUT_PITCH) * Math.sin(BOXOUT_ROLL),
      z: Math.cos(BOXOUT_PITCH) * Math.sin(BOXOUT_ROLL),
      w: Math.cos(BOXOUT_PITCH) * Math.cos(BOXOUT_ROLL),
    },
  },
  right: {
    x: 0.44,
    y: -0.02,
    z: 0.3,
    palm: {
      x: Math.sin(BOXOUT_PITCH) * Math.cos(-BOXOUT_ROLL),
      y: -Math.sin(BOXOUT_PITCH) * Math.sin(-BOXOUT_ROLL),
      z: Math.cos(BOXOUT_PITCH) * Math.sin(-BOXOUT_ROLL),
      w: Math.cos(BOXOUT_PITCH) * Math.cos(-BOXOUT_ROLL),
    },
  },
};

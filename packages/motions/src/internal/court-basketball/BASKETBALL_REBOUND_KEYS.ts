import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/**
 * Shoulder-relative rebound keys for both hands.
 *
 * Both palms load near chest level during the push (`load`), reach high above
 * the head with inward palms at the apex (`grab`), and pull the ball firmly to
 * the chin (`secure`) through touchdown and landing recovery (FIBA WABC Level 1
 * pp. 235–238).
 */
export const BASKETBALL_REBOUND_KEYS: Readonly<
  Record<
    "load" | "grab" | "secure",
    Readonly<Record<AutoMovieHumanSide, IBasketballGoalSpec>>
  >
> = {
  load: {
    left: {
      x: 0.16,
      y: -0.04,
      z: 0.24,
      palm: {
        x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
      },
    },
    right: {
      x: 0.16,
      y: -0.04,
      z: 0.24,
      palm: {
        x: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        w: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
      },
    },
  },
  grab: {
    left: {
      x: 0.04,
      y: 0.68,
      z: 0.26,
      palm: {
        x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
      },
    },
    right: {
      x: 0.04,
      y: 0.68,
      z: 0.26,
      palm: {
        x: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        w: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
      },
    },
  },
  secure: {
    left: {
      x: 0.02,
      y: -0.08,
      z: 0.32,
      palm: {
        x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
      },
    },
    right: {
      x: 0.02,
      y: -0.08,
      z: 0.32,
      palm: {
        x: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
        w: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
      },
    },
  },
};

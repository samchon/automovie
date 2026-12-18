import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/**
 * Chest-pass keys before the shoulders.
 *
 * The ball's centre stands on the midline at `ready` and `stroke`, with the
 * palms side-on. The open palms turn in the follow-through (`strokeEnd`).
 */
export const BASKETBALL_CHEST_PASS_KEYS: Readonly<
  Record<
    AutoMovieHumanSide,
    Readonly<Record<"ready" | "stroke" | "strokeEnd", IBasketballGoalSpec>>
  >
> = {
  left: {
    ready: {
      x: 0,
      y: -0.2,
      z: 0.31,
      palm: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    },
    stroke: {
      x: 0,
      y: -0.25,
      z: 0.76,
      palm: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    },
    strokeEnd: {
      x: 0.06,
      y: -0.25,
      z: 0.84,
      palm: { x: 0.5, y: 0, z: 0.5, w: Math.SQRT1_2 },
    },
  },
  right: {
    ready: {
      x: 0,
      y: -0.2,
      z: 0.31,
      palm: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    },
    stroke: {
      x: 0,
      y: -0.25,
      z: 0.76,
      palm: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
    },
    strokeEnd: {
      x: 0.06,
      y: -0.25,
      z: 0.84,
      palm: { x: 0.5, y: 0, z: -0.5, w: Math.SQRT1_2 },
    },
  },
};

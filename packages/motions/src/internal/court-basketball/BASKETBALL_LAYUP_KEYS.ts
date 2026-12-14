import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/**
 * Shoulder-relative layup key poses for the finishing and off-hand arms.
 *
 * The ball tucks near the torso during the gather stride, lifts past the
 * shoulder on takeoff, extends high toward the rim/backboard at release, and
 * finishes softly overhead while the off-hand protects the gather and clears
 * (FIBA WABC Level 1 pp. 201–202).
 */
export const BASKETBALL_LAYUP_KEYS: Readonly<
  Record<
    "finish" | "guard",
    Readonly<
      Record<
        "gather" | "lift" | "release" | "follow",
        Readonly<Record<AutoMovieHumanSide, IBasketballGoalSpec>>
      >
    >
  >
> = {
  finish: {
    gather: {
      left: {
        x: 0.08,
        y: -0.22,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 8), z: Math.sin(Math.PI / 8), w: 0 },
      },
      right: {
        x: 0.08,
        y: -0.22,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 8), z: Math.sin(Math.PI / 8), w: 0 },
      },
    },
    lift: {
      left: {
        x: 0.12,
        y: 0.24,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 6), z: Math.sin(Math.PI / 6), w: 0 },
      },
      right: {
        x: 0.12,
        y: 0.24,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 6), z: Math.sin(Math.PI / 6), w: 0 },
      },
    },
    release: {
      left: {
        x: 0.12,
        y: 0.72,
        z: 0.32,
        palm: { x: 0, y: Math.cos(Math.PI / 6), z: Math.sin(Math.PI / 6), w: 0 },
      },
      right: {
        x: 0.12,
        y: 0.72,
        z: 0.32,
        palm: { x: 0, y: Math.cos(Math.PI / 6), z: Math.sin(Math.PI / 6), w: 0 },
      },
    },
    follow: {
      left: {
        x: 0.12,
        y: 0.74,
        z: 0.36,
        palm: {
          x: 0,
          y: Math.cos((40 * Math.PI) / 180),
          z: Math.sin((40 * Math.PI) / 180),
          w: 0,
        },
      },
      right: {
        x: 0.12,
        y: 0.74,
        z: 0.36,
        palm: {
          x: 0,
          y: Math.cos((40 * Math.PI) / 180),
          z: Math.sin((40 * Math.PI) / 180),
          w: 0,
        },
      },
    },
  },
  guard: {
    gather: {
      left: {
        x: -0.08,
        y: -0.2,
        z: 0.34,
        palm: {
          x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
      right: {
        x: -0.08,
        y: -0.2,
        z: 0.34,
        palm: {
          x: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
    },
    lift: {
      left: {
        x: 0.06,
        y: 0.18,
        z: 0.32,
        palm: {
          x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
      right: {
        x: 0.06,
        y: 0.18,
        z: 0.32,
        palm: {
          x: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
    },
    release: {
      left: {
        x: 0.22,
        y: 0.12,
        z: 0.24,
        palm: {
          x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
      right: {
        x: 0.22,
        y: 0.12,
        z: 0.24,
        palm: {
          x: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
    },
    follow: {
      left: {
        x: 0.24,
        y: 0.06,
        z: 0.22,
        palm: {
          x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
      right: {
        x: 0.24,
        y: 0.06,
        z: 0.22,
        palm: {
          x: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
    },
  },
};

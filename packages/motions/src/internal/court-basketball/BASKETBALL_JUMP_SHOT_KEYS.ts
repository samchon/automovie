import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/**
 * Shoulder-relative jump-shot key poses for shooting and guide hands.
 *
 * The ball rises from the chest pocket (`gather`) to above the shooting brow
 * (`lift`) and releases high ahead of the shoulder (`release`), finishing with
 * a forward-down wrist flick (`follow`) while the guide hand stays tall and
 * quiet (FIBA WABC Level 1 pp. 166–170; Okazaki et al. 2015).
 */
export const BASKETBALL_JUMP_SHOT_KEYS: Readonly<
  Record<
    "shoot" | "guide",
    Readonly<
      Record<
        "gather" | "lift" | "release" | "follow",
        Readonly<Record<AutoMovieHumanSide, IBasketballGoalSpec>>
      >
    >
  >
> = {
  shoot: {
    gather: {
      left: {
        x: 0.04,
        y: -0.18,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 8), z: Math.sin(Math.PI / 8), w: 0 },
      },
      right: {
        x: 0.04,
        y: -0.18,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 8), z: Math.sin(Math.PI / 8), w: 0 },
      },
    },
    lift: {
      left: {
        x: 0.08,
        y: 0.28,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 8), z: Math.sin(Math.PI / 8), w: 0 },
      },
      right: {
        x: 0.08,
        y: 0.28,
        z: 0.34,
        palm: { x: 0, y: Math.cos(Math.PI / 8), z: Math.sin(Math.PI / 8), w: 0 },
      },
    },
    release: {
      left: {
        x: 0.1,
        y: 0.62,
        z: 0.36,
        palm: {
          x: 0,
          y: Math.cos((35 * Math.PI) / 180),
          z: Math.sin((35 * Math.PI) / 180),
          w: 0,
        },
      },
      right: {
        x: 0.1,
        y: 0.62,
        z: 0.36,
        palm: {
          x: 0,
          y: Math.cos((35 * Math.PI) / 180),
          z: Math.sin((35 * Math.PI) / 180),
          w: 0,
        },
      },
    },
    follow: {
      left: {
        x: 0.1,
        y: 0.66,
        z: 0.4,
        palm: {
          x: 0,
          y: Math.cos((62.5 * Math.PI) / 180),
          z: Math.sin((62.5 * Math.PI) / 180),
          w: 0,
        },
      },
      right: {
        x: 0.1,
        y: 0.66,
        z: 0.4,
        palm: {
          x: 0,
          y: Math.cos((62.5 * Math.PI) / 180),
          z: Math.sin((62.5 * Math.PI) / 180),
          w: 0,
        },
      },
    },
  },
  guide: {
    gather: {
      left: {
        x: -0.04,
        y: -0.16,
        z: 0.34,
        palm: {
          x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
      right: {
        x: -0.04,
        y: -0.16,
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
        x: -0.08,
        y: 0.28,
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
        y: 0.28,
        z: 0.34,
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
        x: 0.04,
        y: 0.44,
        z: 0.34,
        palm: {
          x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
      right: {
        x: 0.04,
        y: 0.44,
        z: 0.34,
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
        x: 0.08,
        y: 0.42,
        z: 0.32,
        palm: {
          x: -Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
          y: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          z: Math.cos((35 * Math.PI) / 180) * Math.SQRT1_2,
          w: Math.sin((35 * Math.PI) / 180) * Math.SQRT1_2,
        },
      },
      right: {
        x: 0.08,
        y: 0.42,
        z: 0.32,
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

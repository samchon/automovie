import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The fighting stance of the IBA coaching manual, pp. 34 to 39, from a novice to
 * an elite. Repeats scatter less with practice (Schmidt et al. 1979, the
 * impulse-variability model).
 *
 * The length counts shoulder widths between the feet. The bounce counts shares
 * of the knees' sink and dips per second.
 */
export const GUARD_STANCE_RANGES = {
  length: {
    key: "guard.stance.length",
    novice: 1.05,
    elite: 1.2,
    unit: "",
    scatter: [0.08, 0.04],
    axis: "path",
    source: {
      type: "provisional",
      missing:
        "a measured fighting stance length by skill; guides give 1.0 to 1.3 shoulder widths",
    },
  },
  turn: {
    key: "guard.stance.turn",
    novice: 22,
    elite: 30,
    unit: "degrees",
    scatter: [0.15, 0.07],
    axis: "path",
    source: {
      type: "provisional",
      missing: "a measured stance turn by skill; the coached turn is 30 degrees",
    },
  },
  knee: {
    key: "guard.stance.knee",
    novice: 26,
    elite: 32,
    unit: "degrees",
    scatter: [0.12, 0.06],
    axis: "path",
    source: {
      type: "provisional",
      missing:
        "a measured stance knee flexion by skill; the coached band is 25 to 45 degrees",
    },
  },
  tuck: {
    key: "guard.stance.tuck",
    novice: 6,
    elite: 12,
    unit: "degrees",
    scatter: [0.2, 0.08],
    axis: "path",
    source: {
      type: "provisional",
      missing:
        "a measured chin tuck by skill; the coached tuck is about 12 degrees",
    },
  },
  bounce: {
    key: "guard.bounce.share",
    novice: 0.4,
    elite: 1 / 3,
    unit: "",
    scatter: [0.2, 0.1],
    axis: "path",
    source: {
      type: "provisional",
      missing: "a measured bounce height in the guard by skill",
    },
  },
  rate: {
    key: "guard.bounce.rate",
    novice: 1.7,
    elite: 2,
    unit: "Hz",
    scatter: [0.1, 0.05],
    axis: "timing",
    source: {
      type: "provisional",
      missing: "a measured bounce rate in the guard by skill",
    },
  },
} as const satisfies Record<string, IAutoMovieMotionHumanVariation.IRange>;

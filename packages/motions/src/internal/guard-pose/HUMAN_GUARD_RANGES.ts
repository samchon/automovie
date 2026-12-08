import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/**
 * The fighting stance's own quantities (`AutoMovieMotionHumanGuard.take`),
 * each a novice-to-elite range read through
 * `AutoMovieMotionHumanVariation.quantity`, so two fighters, two skills and two
 * takes stand differently within the coached bands:
 *
 * - `length`: the stance's length along its line, in shoulder widths; the
 *   guides' 1.0 to 1.3, a novice's shorter (IBA coaching manual pp. 34 to 39).
 * - `turn`: the body's turn from the line, degrees; a novice stands squarer
 *   than the coached 30.
 * - `knee`: both knees' flexion, degrees, within the coached 25 to 45; a
 *   novice stands taller.
 * - `tuck`: the chin's tuck, degrees; a novice tucks less than the coached 12.
 * - `bounce`: the held root's bounce as a share of the sink, and `rate` its
 *   cycles per second; an elite's lighter and quicker.
 *
 * The novice ends and every scatter are provisional readings of coaching
 * footage (missing: a measured stance geometry and bounce by skill); the
 * scatter narrows with practice as a repeated movement's does (Schmidt et al.
 * 1979).
 */
export const HUMAN_GUARD_RANGES = {
  length: {
    key: "guard.stance.length",
    novice: 1.05,
    elite: 1.2,
    unit: "",
    scatter: [0.08, 0.04],
    axis: "path",
    source: {
      type: "provisional",
      missing: "a measured fighting stance length by skill; guides give 1.0 to 1.3 shoulder widths",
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
      missing: "a measured stance knee flexion by skill; the coached band is 25 to 45 degrees",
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
      missing: "a measured chin tuck by skill; the coached tuck is about 12 degrees",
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

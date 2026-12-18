import type { IAutoMovieMotionLeggedPull } from "@automovie/interface";

/** The standing pony's weight on its fore and hind feet, newtons. */
const WEIGHT: number = 2292 + 1729;

/**
 * The load on the fore feet of a 410 kg highland pony walking at 1 m/s, free and
 * at three of its seven pulls (Ortiz-Laurel and Cowell 2007, "Power Output
 * Measurement on Draught Horses", CIGR Ejournal IX, PM 07 001, section 5).
 *
 * Each row is the pull, the load on the fore feet and the load on the hind
 * feet, newtons.
 */
export const EQUINE_BEARING: readonly IAutoMovieMotionLeggedPull.IBearing[] = (
  [
    [0, 2453.4, 1568.6],
    [260, 2334.8, 1737.1],
    [490, 2286.9, 1826.4],
    [710, 2198.8, 1997.3],
  ] as const
).map(([pull, fore, hind]) => ({
  pull: pull / WEIGHT,
  fore: fore / (fore + hind),
}));

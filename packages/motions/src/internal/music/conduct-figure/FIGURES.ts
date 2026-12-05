import type { IAutoMovieMotionHumanConduct } from "@automovie/interface";

/**
 * Each meter's ictus points, `[in, up]` in shares of the figure's half width
 * and half height about its centre: Rudolf's figures (_The Grammar of
 * Conducting_, 3rd ed., 1995), each beat's ictus reached by its direction
 * from the one before (4/4: down to the first, in to the second, out to the
 * third, up to the fourth). The shares themselves are provisional.
 */
export const FIGURES: Readonly<
  Record<
    IAutoMovieMotionHumanConduct.Meter,
    readonly (readonly [number, number])[]
  >
> = {
  "2/4": [
    [0, -1],
    [-0.2, -0.4],
  ],
  "3/4": [
    [0, -1],
    [-1, -0.6],
    [-0.3, -0.2],
  ],
  "4/4": [
    [0, -1],
    [1, -0.6],
    [-1, -0.6],
    [-0.3, -0.2],
  ],
};

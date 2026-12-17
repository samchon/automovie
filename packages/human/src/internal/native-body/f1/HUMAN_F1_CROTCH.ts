import type { IAutoMovieHumanF1 } from "../f1-contracts/IAutoMovieHumanF1";

/**
 * The crotch's seam: the curve both legs' bands start from, under the
 * perineum from the front fork to the back one, in place of the straight
 * chord across the trunk's end. On the chord the two bands met at each fork
 * in a corner, and their triangles folded through each other there (178
 * degrees), a slit seen from the front.
 *
 * The forks are the trunk's end ring on the median line, 808 mm high, 39 mm
 * forward and 17.7 mm back. Each knot is `[along, depth]` in metres: the
 * distance from the front fork and how far the seam lies under the ring. Three
 * knots carry one arch 4.5 mm deep, as the reference's midline stands (its
 * lowest point 804 mm high, 14 mm forward). `trunk.fork` brings the ring's
 * front to the reference's: without it the fork stood 14 mm farther forward
 * and the bands left it in two pale facets. The bands turn round each fork
 * over 1.2 rad of their clock: over 0.6 they drew a pointed facet from each
 * fork down the inside of each thigh.
 */
export const HUMAN_F1_CROTCH: IAutoMovieHumanF1.ICrotchProfile = {
  knots: [
    { alongM: 0.013, depthM: 0.0035 },
    { alongM: 0.0265, depthM: 0.0045 },
    { alongM: 0.041, depthM: 0.0035 },
  ],
  corner: 1.2,
};

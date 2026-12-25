import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * How the free edge of the lips follows the opening jaw.
 *
 * `corner` is the shift of a mouth corner, forward and up as shares of the lower
 * lip's own shift and sideways as a share of its sagittal length. `slope` ends the
 * cubic from the centre of a lip to its corner. At 2 it is the parabola `s²`.
 *
 * `edge` and `border` are how far the free edge and the vermilion border of the
 * lower lip leave the mandible's turn in the median plane, forward and up as shares
 * of the incisors' way. The lip sinks past the mandible, which uncovers the lower
 * teeth.
 *
 * ESTIMATE: a corner joins a lip that stays and one that goes, so it takes the mean
 * of the two. The centre of the upper lip stays on the maxilla. The lower lip sinks
 * by a tenth of the way at its border and by half as much again at its edge.
 */
export const HUMAN_LIP_OPENING: {
  readonly corner: Readonly<AutoMovieVector3Tuple>;
  readonly slope: number;
  readonly edge: readonly [forward: number, up: number];
  readonly border: readonly [forward: number, up: number];
} = {
  corner: [0.5, 0.5, 0],
  slope: 2,
  edge: [-0.1, -0.15],
  border: [-0.1, -0.1],
};

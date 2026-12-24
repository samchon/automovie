import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * How the free edge of the lips follows the opening jaw.
 *
 * Derived by `convertHumanFaceLaws` from the lip rim. `corner` is the shift of a mouth corner, forward and up as shares of
 * the lower lip's own shift and sideways as a share of its sagittal length,
 * where a negative share narrows the mouth. `slope` ends the cubic Hermite
 * profile from the centre of a lip to its corner. Least squares over both lips
 * leave 0.12 of the span. A slope between 0 and 3 keeps the profile monotone.
 *
 * `edge` and `border` are how far the free edge and the vermilion border of the
 * lower lip leave the mandible's turn at their own places in the median plane,
 * forward and up as shares of the incisors' travel. The lip sinks past the
 * mandible, which uncovers the lower teeth.
 *
 * ESTIMATE: the centre of the upper lip stays on the maxilla, which HM08's rim
 * leaves by 0.4 mm. Neither lip has a stiffness of its own.
 *
 * @reference MakeHuman HM08, `faceunits01` target `jawOpen`, CC0: the lip rim's
 *   motion.
 */
export const HUMAN_LIP_OPENING: {
  readonly corner: Readonly<AutoMovieVector3Tuple>;
  readonly slope: number;
  readonly edge: readonly [forward: number, up: number];
  readonly border: readonly [forward: number, up: number];
} = {
  corner: [0.592, 0.417, -0.031],
  slope: 1.973,
  edge: [-0.106, -0.158],
  border: [-0.093, -0.09],
};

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
 * ESTIMATE: the centre of the lower lip rides the mandible and the centre of the
 * upper lip stays on the maxilla, which HM08's rim leaves by 0.4 mm. Neither
 * lip has a stiffness of its own.
 *
 * @reference MakeHuman HM08, `faceunits01` target `jawOpen`, CC0: the lip rim's
 *   motion.
 */
export const HUMAN_LIP_OPENING: {
  readonly corner: Readonly<AutoMovieVector3Tuple>;
  readonly slope: number;
} = {
  corner: [0.592, 0.417, -0.031],
  slope: 1.973,
};

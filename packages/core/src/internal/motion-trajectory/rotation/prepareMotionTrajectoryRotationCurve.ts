import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareMotionTrajectoryPolynomialValue } from "../polynomial/prepareMotionTrajectoryPolynomialValue";

/**
 * Read a dense rotation vector from four or five polynomial coefficients.
 */
export function prepareMotionTrajectoryRotationCurve(
  terms: readonly IAutoMovieVector3[],
): (u: number) => IAutoMovieVector3 {
  const x: (u: number) => number = prepareMotionTrajectoryPolynomialValue(
    terms[0]!.x,
    terms[1]!.x,
    terms[2]!.x,
    terms[3]!.x,
    terms[4]?.x,
  );
  const y: (u: number) => number = prepareMotionTrajectoryPolynomialValue(
    terms[0]!.y,
    terms[1]!.y,
    terms[2]!.y,
    terms[3]!.y,
    terms[4]?.y,
  );
  const z: (u: number) => number = prepareMotionTrajectoryPolynomialValue(
    terms[0]!.z,
    terms[1]!.z,
    terms[2]!.z,
    terms[3]!.z,
    terms[4]?.z,
  );
  return (u: number): IAutoMovieVector3 => ({ x: x(u), y: y(u), z: z(u) });
}

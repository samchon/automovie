import type { IAutoMovieVector3 } from "@automovie/interface";

/** Evaluate one prepared vector polynomial by Horner's rule. */
export function preparePolynomial(
  coefficients: readonly IAutoMovieVector3[],
): (u: number) => IAutoMovieVector3 {
  const final: number = coefficients.length - 1;
  const leading: IAutoMovieVector3 = coefficients[final]!;
  return (u: number): IAutoMovieVector3 => {
    let { x, y, z } = leading;
    for (let i: number = final - 1; i >= 0; --i) {
      const coefficient: IAutoMovieVector3 = coefficients[i]!;
      x = x * u + coefficient.x;
      y = y * u + coefficient.y;
      z = z * u + coefficient.z;
    }
    return { x, y, z };
  };
}

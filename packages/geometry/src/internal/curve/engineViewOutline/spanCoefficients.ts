import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

/**
 * Coefficients of a span's value over its share from 0 to 1, from the first power up. The value at
 * its first knot stands before them.
 */
export function spanCoefficients(
  outline: IAutoMovieViewOutline.IOutline,
  span: number,
): readonly number[] {
  const quintic: readonly number[] | undefined = outline.hermite?.coefficients[span];
  if (quintic !== undefined) return quintic;
  const { xs, ys, curvatures }: IAutoMovieViewOutline.IOutline["spline"] = outline.spline;
  const h: number = xs[span + 1]! - xs[span]!;
  const near: number = curvatures[span]!;
  const far: number = curvatures[span + 1]!;
  return [
    h * ((ys[span + 1]! - ys[span]!) / h - (h * (2 * near + far)) / 6),
    (h * h * near) / 2,
    (h * h * (far - near)) / 6,
  ];
}

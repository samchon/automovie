import type { AutoMovieVector3Tuple, IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

/** Apply only the rotation to a child direction. */
export function humanArmCurveSpecRotate(
  t: IAutoMovieHumanArmCurveSpec.ITransform,
  d: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (c: number): number =>
      t.axes[0][c]! * d[0] + t.axes[1][c]! * d[1] + t.axes[2][c]! * d[2],
  ) as AutoMovieVector3Tuple;
}

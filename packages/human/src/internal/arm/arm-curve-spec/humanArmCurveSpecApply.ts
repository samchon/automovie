import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmCurveSpec,
} from "@automovie/interface";

/** Apply a transform to a child point. */
export function humanArmCurveSpecApply(
  t: IAutoMovieHumanArmCurveSpec.ITransform,
  p: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [0, 1, 2].map(
    (c: number): number =>
      t.origin[c]! +
      t.axes[0][c]! * p[0] +
      t.axes[1][c]! * p[1] +
      t.axes[2][c]! * p[2],
  ) as AutoMovieVector3Tuple;
}

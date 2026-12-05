import type { AutoMovieVector3Tuple, IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

/** Inverse rigid transform. */
export function humanArmCurveSpecInverse(
  t: IAutoMovieHumanArmCurveSpec.ITransform,
): IAutoMovieHumanArmCurveSpec.ITransform {
  const axes: [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ] = [
    [t.axes[0][0], t.axes[1][0], t.axes[2][0]],
    [t.axes[0][1], t.axes[1][1], t.axes[2][1]],
    [t.axes[0][2], t.axes[1][2], t.axes[2][2]],
  ];
  const o: AutoMovieVector3Tuple = [0, 1, 2].map(
    (c: number): number =>
      -(
        axes[0][c]! * t.origin[0] +
        axes[1][c]! * t.origin[1] +
        axes[2][c]! * t.origin[2]
      ),
  ) as AutoMovieVector3Tuple;
  return { origin: o, axes };
}

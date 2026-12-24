import { AutoMovieGeometryBernsteinAlgebra64 } from "@automovie/geometry";

/** Control values of the rate of each polynomial over a span of the given length. */
export function rateControls(
  controls: readonly (readonly number[])[],
  seconds: number,
): readonly (readonly number[])[] {
  return controls.map((one: readonly number[]): readonly number[] =>
    AutoMovieGeometryBernsteinAlgebra64.dScalar(one, 1 / seconds),
  );
}

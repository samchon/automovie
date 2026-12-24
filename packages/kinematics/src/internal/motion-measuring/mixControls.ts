import type { IAutoMovieVector3 } from "@automovie/interface";

/** Control values of `v.x` times the first, `v.y` times the second and `v.z` times the third polynomial. */
export function mixControls(
  controls: readonly (readonly number[])[],
  v: IAutoMovieVector3,
): readonly number[] {
  return controls[0]!.map(
    (value: number, index: number): number =>
      v.x * value + v.y * controls[1]![index]! + v.z * controls[2]![index]!,
  );
}

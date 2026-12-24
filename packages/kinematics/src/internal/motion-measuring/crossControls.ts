import type { IAutoMovieVector3 } from "@automovie/interface";

/** Control values of the cross product of `a` with a vector whose components are polynomials. */
export function crossControls(
  a: IAutoMovieVector3,
  b: readonly (readonly number[])[],
): readonly (readonly number[])[] {
  const [x, y, z] = b;
  return [
    z!.map(
      (value: number, index: number): number => a.y * value - a.z * y![index]!,
    ),
    x!.map(
      (value: number, index: number): number => a.z * value - a.x * z![index]!,
    ),
    y!.map(
      (value: number, index: number): number => a.x * value - a.y * x![index]!,
    ),
  ];
}

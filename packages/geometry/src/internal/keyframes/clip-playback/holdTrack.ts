import type { IAutoMovieTrack } from "@automovie/interface";

/**
 * Prepare the reader of a track that holds one value at every second.
 *
 * All its keys have the bits of the first, and the tangents of a cubic spline are zero. Such
 * a track needs no segment, so no search of its key times.
 *
 * @returns Undefined where the value changes.
 */
export function holdTrack(
  { values, times, interpolation }: IAutoMovieTrack,
): (() => number[]) | undefined {
  const stride: number = values.length / times.length;
  const cubic: boolean = interpolation === "cubicspline";
  // A cubic spline stores the tangent before, the value and the tangent after of each key.
  const width: number = cubic ? stride / 3 : stride;
  const first: number = cubic ? width : 0;
  for (let key: number = 0; key < times.length; ++key)
    for (let c: number = 0; c < width; ++c) {
      const at: number = key * stride + first + c;
      if (!Object.is(values[at], values[first + c])) return undefined;
      // A lone key is never left, so nothing reads its tangents.
      if (
        cubic &&
        times.length > 1 &&
        (values[at -
        width] !== 0 ||
        values[at +
        width] !== 0)
      )
        return undefined;
    }
  const value: readonly number[] = values.slice(first, first + width);
  return () => value.slice();
}

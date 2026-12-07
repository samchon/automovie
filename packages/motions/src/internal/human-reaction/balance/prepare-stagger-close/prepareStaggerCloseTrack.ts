import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Interpolate the close's existing uniform integration grid, holding its last
 * point.
 */
export function prepareStaggerCloseTrack(
  values: readonly IAutoMovieVector3[],
  start: number,
  step: number,
): (t: number) => IAutoMovieVector3 {
  const last: number = values.length - 1;
  const segments: readonly ((u: number) => IAutoMovieVector3)[] = values.map(
    (value: IAutoMovieVector3, i: number): ((u: number) => IAutoMovieVector3) =>
      AutoMovieEngineVector3.prepareLerp(value, values[Math.min(last, i + 1)]!),
  );
  return (t: number): IAutoMovieVector3 => {
    const sample: number = Math.min(last, (t - start) / step);
    const i: number = Math.floor(sample);
    return segments[i]!(sample - i);
  };
}

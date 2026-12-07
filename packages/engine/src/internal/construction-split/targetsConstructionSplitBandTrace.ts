import type { IAutoMovieConstructionSplitBandTrace } from "@automovie/interface";

export function targetsConstructionSplitBandTrace(
  values: readonly number[],
  backward: readonly number[],
): IAutoMovieConstructionSplitBandTrace.ITarget[] {
  return values.map(
    (
      value: number,
      index: number,
    ): IAutoMovieConstructionSplitBandTrace.ITarget =>
      backward.includes(index)
        ? { kind: "backward" }
        : { kind: "finite", value },
  );
}

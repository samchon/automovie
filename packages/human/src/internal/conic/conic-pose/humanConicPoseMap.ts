import type { IAutoMovieHumanConicPose } from "@automovie/interface";

/**
 * The map of stations from a reference path to its posed path, of slope 1 on every run and before the first centre and past the
 * last, and linear across each turn's span. A run after a turn ends where the posed path's run ends, at its far centre's set-back,
 * and keeps its reference length back from there; the first run starts at the first centre. Each turn's span lies between its
 * neighbours' runs, so it takes the turn's own change of arclength and any change of the following segment's length. Null when the
 * two paths' breakpoints are the same numbers, where the map is the identity; a span left without length is refused.
 */
export function humanConicPoseMap(
  reference: IAutoMovieHumanConicPose.IPath,
  posed: IAutoMovieHumanConicPose.IPath,
): IAutoMovieHumanConicPose.MapResult {
  const x: number[] = breaks(reference);
  const to: number[] = breaks(posed);
  // The posed breakpoints: each turn's start as the engine dates it, and each turn's span ending where the next run, of its reference
  // length, starts.
  const y: number[] = to.map((station: number, i: number): number =>
    i >= 2 && i % 2 === 0 && i + 1 < to.length
      ? to[i + 1]! - (x[i + 1]! - x[i]!)
      : station,
  );
  if (
    y.some(
      (station: number, i: number): boolean =>
        i >= 1 && station <= y[i - 1]! && x[i]! > x[i - 1]!,
    )
  )
    throw new Error("pose: a turn's span is left without length");
  if (x.every((s: number, i: number): boolean => s === y[i])) return null;
  return (station: number): number => {
    if (station <= x[0]!) return y[0]! + (station - x[0]!);
    for (let i: number = 1; i < x.length; ++i)
      if (station <= x[i]!)
        return x[i] === x[i - 1]
          ? y[i]!
          : y[i - 1]! +
              ((y[i]! - y[i - 1]!) * (station - x[i - 1]!)) /
                (x[i]! - x[i - 1]!);
    return y.at(-1)! + (station - x.at(-1)!);
  };
}

/**
 * The stations where a path's law changes: its start, each turn's start and end, and its end.
 */
function breaks(c: IAutoMovieHumanConicPose.IPath): number[] {
  return [
    0,
    ...c.starts.flatMap((start: number, i: number): number[] => [
      start,
      start + 2 * c.halves[i]!,
    ]),
    c.total,
  ];
}

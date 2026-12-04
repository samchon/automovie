import type { IAutoMovieHumanConicPose } from "@automovie/interface";

export function map(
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

/*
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

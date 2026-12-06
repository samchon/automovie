import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

/** Bind a root loop's phase centre and station range for cell queries. */
export function humanBodyRootsPrepareInside(
  loop: IAutoMovieHumanBodyRoots.InsideLoop,
): (s: number, t: number) => boolean {
  let low: number = Infinity;
  let high: number = -Infinity;
  let sum: number = 0;
  for (const [station, phase] of loop) {
    low = Math.min(low, station);
    high = Math.max(high, station);
    sum += phase;
  }
  const centre: number = sum / loop.length;
  return (s: number, t: number): boolean => {
    if (s >= high || s < low) return false;
    const phase: number =
      t + 2 * Math.PI * Math.round((centre - t) / (2 * Math.PI));
    let crossings: boolean = false;
    for (
      let i: number = 0, j: number = loop.length - 1;
      i < loop.length;
      j = i++
    ) {
      const a: [number, number] = loop[i]!;
      const b: [number, number] = loop[j]!;
      if (
        a[0] > s !== b[0] > s &&
        phase < ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]) + a[1]
      )
        crossings = !crossings;
    }
    return crossings;
  };
}

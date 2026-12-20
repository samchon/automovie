import type { IAutoMovieProfilePoint } from "@automovie/interface";

/** Intersections with a coordinate line. A vertex is counted by its rising side. */
export function planarCuts(
  points: readonly IAutoMovieProfilePoint[], along: "x" | "y", at: number,
): number[] {
  const across = along === "x" ? "y" : "x";
  const cuts: number[] = [];
  let a = points.at(-1)!;
  for (const b of points) {
    if ((a[across] <= at) !== (b[across] <= at)) {
      const t = (at - a[across]) / (b[across] - a[across]);
      cuts.push(a[along] + t * (b[along] - a[along]));
    }
    a = b;
  }
  return cuts.sort((a, b) => a - b);
}

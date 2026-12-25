import type {
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

/** The ends of what a box covers of a line or a point, seen from above. */
export function lineProbes(
  box: IAutoMovieWorldBounds, points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  const [from, to]: IAutoMovieVector3[] = [points[0]!, points.at(-1)!];
  let first: number = 0;
  let last: number = 1;
  for (const k of ["x", "z"] as const) {
    const span: number = to![k] - from![k];
    if (span === 0) {
      if (from![k] < box.min[k] || from![k] > box.max[k]) return [];
      continue;
    }
    const a: number = (box.min[k] - from![k]) / span;
    const b: number = (box.max[k] - from![k]) / span;
    first = Math.max(first, Math.min(a, b));
    last = Math.min(last, Math.max(a, b));
  }
  if (first > last) return [];
  return [first, last].map((share) => ({
    x: from!.x + share * (to!.x - from!.x),
    y: from!.y + share * (to!.y - from!.y),
    z: from!.z + share * (to!.z - from!.z),
  }));
}

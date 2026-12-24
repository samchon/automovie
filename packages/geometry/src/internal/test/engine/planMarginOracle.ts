import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read the margin of a support in plan without building its hull: every two
 * points whose line leaves all others on one side are an edge.
 *
 * The points must span an area, be of the order of 1 and stand near the origin.
 */
export function planMarginOracle(
  points: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  const edges: [IAutoMovieVector3, IAutoMovieVector3][] = [];
  for (const a of points)
    for (const b of points) {
      const length: number = Math.hypot(b.x - a.x, b.z - a.z);
      if (length === 0) continue;
      if (points.every((p: IAutoMovieVector3): boolean => side(a, b, p) >= -1e-12 * length)) edges.push([a, b]);
    }
  return (point: IAutoMovieVector3): number => {
    const inside: boolean = edges.every(([a, b]): boolean => side(a, b, point) >= 0);
    const distance: number = Math.min(
      ...edges.map(([a, b]): number => {
        const [x, z]: number[] = [b.x - a.x, b.z - a.z];
        const share: number = Math.min(
          1,
          Math.max(0, ((point.x - a.x) * x! + (point.z - a.z) * z!) / (x! * x! + z! * z!)),
        );
        return Math.hypot(point.x - a.x - share * x!, point.z - a.z - share * z!);
      }),
    );
    return inside ? distance : -distance;
  };
}

function side(a: IAutoMovieVector3, b: IAutoMovieVector3, p: IAutoMovieVector3): number {
  return (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
}

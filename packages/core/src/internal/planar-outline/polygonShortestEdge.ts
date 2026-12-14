import type { IAutoMoviePlanarPoint } from "@automovie/interface";

export function polygonShortestEdge(
  polygon: readonly IAutoMoviePlanarPoint[],
): number {
  let shortest: number = Infinity;
  for (let index: number = 0; index < polygon.length; ++index) {
    const point: IAutoMoviePlanarPoint = polygon[index]!;
    const next: IAutoMoviePlanarPoint = polygon[(index + 1) % polygon.length]!;
    shortest = Math.min(
      shortest,
      Math.hypot(next.x - point.x, next.y - point.y),
    );
  }
  return shortest;
}

import type {
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Bound the endpoint vertices or the boxes' corners in the passage frame. */
export function encloseSockPoints(
  points: readonly IAutoMovieVector3[],
): IAutoMoviePropBox {
  return {
    min: {
      x: Math.min(...points.map(({ x }): number => x)),
      y: Math.min(...points.map(({ y }): number => y)),
      z: Math.min(...points.map(({ z }): number => z)),
    },
    max: {
      x: Math.max(...points.map(({ x }): number => x)),
      y: Math.max(...points.map(({ y }): number => y)),
      z: Math.max(...points.map(({ z }): number => z)),
    },
  };
}

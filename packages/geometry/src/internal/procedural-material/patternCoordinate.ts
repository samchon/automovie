import type { IAutoMovieProceduralPattern } from "@automovie/interface";

export function patternCoordinate(
  axis: readonly [number, number, number],
  factor: number = 1,
): IAutoMovieProceduralPattern {
  return {
    type: "coordinate",
    direction: {
      x: factor * axis[0],
      y: factor * axis[1],
      z: factor * axis[2],
    },
  };
}

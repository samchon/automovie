import type { IAutoMovieProceduralPattern } from "@automovie/interface";

/** Three axis projections at one frequency in feature space. */
export function patternSpace(
  factor: number = 1,
): IAutoMovieProceduralPattern.IPlace {
  return {
    x: { type: "coordinate", direction: { x: factor, y: 0, z: 0 } },
    y: { type: "coordinate", direction: { x: 0, y: factor, z: 0 } },
    z: { type: "coordinate", direction: { x: 0, y: 0, z: factor } },
  };
}

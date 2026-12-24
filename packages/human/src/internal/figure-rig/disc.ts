import type { IAutoMovieRigSurfacePatch } from "@automovie/interface";

/** Corners of a disc about the origin. They miss the round border by 1.9 % of the radius. */
export function disc(
  radius: number,
): readonly IAutoMovieRigSurfacePatch.ICorner[] {
  return Array.from(
    { length: CORNERS },
    (_, index): IAutoMovieRigSurfacePatch.ICorner => {
      const angle: number = (2 * Math.PI * index) / CORNERS;
      return { x: radius * Math.cos(angle), z: radius * Math.sin(angle) };
    },
  );
}

const CORNERS: number = 16;

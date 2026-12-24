import type { IAutoMovieRigSurfacePatch } from "@automovie/interface";

/** The corners of a rectangle about the middle of `x`, from one `z` to another. */
export function rectangle(
  width: number,
  from: number,
  to: number,
): readonly IAutoMovieRigSurfacePatch.ICorner[] {
  const half: number = width / 2;
  return [
    { x: -half, z: from },
    { x: half, z: from },
    { x: half, z: to },
    { x: -half, z: to },
  ];
}

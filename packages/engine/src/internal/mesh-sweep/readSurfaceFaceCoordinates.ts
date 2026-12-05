import type { IAutoMovieSurfaceCage } from "@automovie/interface";

/** Admit one addressed cage quad and its four normalized chart coordinates. */
export function readSurfaceFaceCoordinates(
  cage: IAutoMovieSurfaceCage,
  face: number,
  label: string,
): IAutoMovieSurfaceCage["corners"][number] {
  const corners: IAutoMovieSurfaceCage["corners"][number] | undefined =
    cage.corners[face];
  const quad: IAutoMovieSurfaceCage["cage"]["faces"][number] | undefined =
    corners === undefined ? undefined : cage.cage.faces[face];
  if (corners === undefined || quad === undefined)
    throw new Error(`${label} lies on face ${face}, which is out of range`);
  if (quad.length !== 4 || corners.length !== 4)
    throw new Error(`${label} lies on face ${face}, which is not a quad`);
  const patch: number = corners[0]!.patch;
  if (cage.patches[patch] === undefined)
    throw new Error(`${label} has an invalid surface patch on face ${face}`);
  for (const corner of corners)
    if (
      corner.patch !== patch ||
      corner.s < 0 ||
      corner.s > 1 ||
      corner.t < 0 ||
      corner.t > 1
    )
      throw new Error(`${label} has invalid chart coordinates on face ${face}`);
  return corners;
}

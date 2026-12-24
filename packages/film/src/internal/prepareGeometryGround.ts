import {
  IAutoMovieWorldDesign,
  type IAutoMovieGroundQueryPoint,
  type IAutoMovieReadGeometryGround,
} from "@automovie/interface";

import { listGeometryGround } from "./listGeometryGround";

/**
 * Read a world surface at an XZ point in metres; no surface returns height
 * zero, null surface and walkable=false.
 *
 * Where surfaces lie over each other, as a bridge over a road, the first
 * declared one answers. Given the height of something that stands there, the
 * surface nearest to that height answers instead.
 */
export function prepareGeometryGround(
  world: Pick<IAutoMovieWorldDesign, "surfaces"> | null,
): (
  point: IAutoMovieGroundQueryPoint,
  standing?: number,
) => IAutoMovieReadGeometryGround.IResult {
  const list: ReturnType<typeof listGeometryGround> = listGeometryGround(world);
  return (
    point: IAutoMovieGroundQueryPoint,
    standing?: number,
  ): IAutoMovieReadGeometryGround.IResult => {
    let found: IAutoMovieReadGeometryGround.IResult | null = null;
    for (const candidate of list(point)) {
      if (standing === undefined) return candidate;
      if (
        found === null ||
        Math.abs(candidate.height - standing) < Math.abs(found.height - standing)
      )
        found = candidate;
    }
    return found ?? { height: 0, surface: null, walkable: false };
  };
}

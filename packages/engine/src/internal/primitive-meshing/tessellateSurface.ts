import type {
  IAutoMovieFootprint,
  IAutoMovieHeightRule,
  IAutoMovieSurface,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSpace } from "../../space";
import { latticeCuts } from "./latticeCuts";
import { prepareClipConvexPlan } from "./prepareClipConvexPlan";
import { tessellatePolygons } from "./tessellatePolygons";

export function tessellateSurface(
  surface: IAutoMovieSurface,
): IAutoMovieTessellation | null {
  const footprint: IAutoMovieFootprint =
    AutoMovieEngineSpace.surfaceFootprint(surface);
  const pieces: IAutoMovieVector3[][] =
    AutoMovieEngineSpace.footprintConvexPieces(footprint);
  if (pieces.length === 0) return null;
  if (surface.height?.kind !== "heightfield")
    return tessellatePolygons(surface, pieces);

  const rule: IAutoMovieHeightRule.IHeightfield = surface.height;
  const cells: IAutoMovieVector3[][] = [];
  for (const piece of pieces) {
    const xs: number[] = latticeCuts(
      Math.min(...piece.map((point: IAutoMovieVector3): number => point.x)),
      Math.max(...piece.map((point: IAutoMovieVector3): number => point.x)),
      rule.originX,
      rule.spacingX,
      rule.columns,
    );
    const zs: number[] = latticeCuts(
      Math.min(...piece.map((point: IAutoMovieVector3): number => point.z)),
      Math.max(...piece.map((point: IAutoMovieVector3): number => point.z)),
      rule.originZ,
      rule.spacingZ,
      rule.rows,
    );
    if (xs.length < 2 || zs.length < 2) continue;
    const clip = prepareClipConvexPlan(piece);
    for (let x: number = 0; x + 1 < xs.length; ++x)
      for (let z: number = 0; z + 1 < zs.length; ++z) {
        const clipped: IAutoMovieVector3[] = clip([
          { x: xs[x]!, y: 0, z: zs[z]! },
          { x: xs[x + 1]!, y: 0, z: zs[z]! },
          { x: xs[x + 1]!, y: 0, z: zs[z + 1]! },
          { x: xs[x]!, y: 0, z: zs[z + 1]! },
        ]);
        if (clipped.length >= 3) cells.push(clipped);
      }
  }
  return tessellatePolygons(surface, cells);
}

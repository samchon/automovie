import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import type {
  IAutoMovieFootprint,
  IAutoMovieHeightRule,
  IAutoMovieSurface,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGroundDrawing } from "../graded-ground/IGroundDrawing";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { tessellateGround } from "../graded-ground/tessellateGround";
import { latticeCuts } from "./latticeCuts";
import { prepareClipConvexPlan } from "./prepareClipConvexPlan";
import { tessellatePolygons } from "./tessellatePolygons";

export function tessellateSurface(
  surface: IAutoMovieSurface,
  drawing?: IGroundDrawing,
): IAutoMovieTessellation | null {
  const footprint: IAutoMovieFootprint =
    AutoMovieGeometrySpace.surfaceFootprint(surface);
  const pieces: IAutoMovieVector3[][] =
    AutoMovieGeometrySpace.footprintConvexPieces(footprint);
  if (pieces.length === 0) return null;
  if (surface.height?.kind === "graded") {
    const { ground, triangles }: IGroundDrawing =
      drawing ?? prepareGroundTriangles(surface.height);
    return tessellateGround(ground, triangles, [{ pieces, drawn: true }])[0]!;
  }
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

import type {
  IAutoMovieFootprint,
  IAutoMovieGeometryError,
  IAutoMovieHeightRule,
  IAutoMovieResult,
  IAutoMovieSurface,
  IAutoMovieTessellation,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import { missGeometry } from "../geometry-result/missGeometry";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IGroundDrawing } from "../graded-ground/IGroundDrawing";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { tessellateGround } from "../graded-ground/tessellateGround";
import { triangulatePlanarParts } from "../planar-region/triangulatePlanarParts";
import { latticeCuts } from "./latticeCuts";
import { prepareClipConvexPlan } from "./prepareClipConvexPlan";
import { tessellatePolygons } from "./tessellatePolygons";

/**
 * Draw one surface in triangles, in world metres.
 *
 * @param drawing The triangles of its graded rule, where the caller has them.
 * @returns The mesh. A graded ground whose tolerance takes more triangles than there is
 *   room for comes as fine as it got, with a finding that states its greatest miss in
 *   metres. A footprint that encloses no area has none.
 */
export function tessellateSurface(
  surface: IAutoMovieSurface,
  drawing?: IGroundDrawing,
): IAutoMovieResult<IAutoMovieTessellation, IAutoMovieGeometryError, IAutoMovieTessellation | null> {
  const footprint: IAutoMovieFootprint =
    AutoMovieGeometrySpace.surfaceFootprint(surface);
  let pieces: IAutoMovieVector3[][] =
    AutoMovieGeometrySpace.footprintConvexPieces(footprint);
  let regionErrors: readonly IAutoMovieGeometryError[] = [];
  if (pieces.length === 0) {
    const parted = triangulatePlanarParts(
      footprint.outer.plan,
      footprint.holes.map(({ plan }) => plan),
      "surface",
    );
    if (parted.value.length === 0)
      return refuseGeometry("surface", "The footprint of the surface encloses no area, so nothing is drawn.", {
        path: "$input.polygon", value: surface.id, expected: "A footprint that encloses an area", fix: "Give the corners of an area.",
      });
    regionErrors = parted.success ? [] : parted.errors;
    pieces = parted.value.flatMap(({ points, triangles }): IAutoMovieVector3[][] => {
      const tris: IAutoMovieVector3[][] = [];
      for (let i: number = 0; i < triangles.length; i += 3) {
        const p0 = points[triangles[i]!]!;
        const p1 = points[triangles[i + 1]!]!;
        const p2 = points[triangles[i + 2]!]!;
        tris.push([
          { x: p0.x, y: 0, z: p0.y },
          { x: p1.x, y: 0, z: p1.y },
          { x: p2.x, y: 0, z: p2.y },
        ]);
      }
      return tris;
    });
  }
  const finish = (
    value: IAutoMovieTessellation,
    extra: readonly IAutoMovieGeometryError[] = [],
  ): IAutoMovieResult<IAutoMovieTessellation, IAutoMovieGeometryError, IAutoMovieTessellation | null> => {
    const errors: readonly IAutoMovieGeometryError[] = [...regionErrors, ...extra];
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  };
  if (surface.height.kind === "graded") {
    const { ground, triangles }: IGroundDrawing =
      drawing ?? prepareGroundTriangles(surface.height);
    const value: IAutoMovieTessellation | null = tessellateGround(
      ground,
      triangles,
      [{ pieces, drawn: true }],
    )[0]!;
    if (value === null) return beside();
    if (triangles.miss === null) return finish(value);
    return finish(value, [
      missGeometry(
        "surface",
        `The ground may miss its rule by ${triangles.miss} m. A tolerance of ${ground.tolerance} m takes more triangles than there is room for.`,
        {
          path: "$input.height.tolerance",
          value: triangles.miss,
          expected: `A miss of at most ${ground.tolerance} m`,
          fix: `Give a tolerance of ${triangles.miss} m, or a smaller or smoother ground.`,
        },
      ),
    ]);
  }
  if (surface.height.kind !== "heightfield")
    return finish(tessellatePolygons(surface, pieces));

  const rule: IAutoMovieHeightRule.IHeightfield = surface.height;
  const cells: IAutoMovieVector3[][] = [];
  for (const piece of pieces) {
    let minX: number = Infinity;
    let maxX: number = -Infinity;
    let minZ: number = Infinity;
    let maxZ: number = -Infinity;
    for (let i: number = 0; i < piece.length; ++i) {
      const point: IAutoMovieVector3 = piece[i]!;
      if (point.x < minX) minX = point.x;
      if (point.x > maxX) maxX = point.x;
      if (point.z < minZ) minZ = point.z;
      if (point.z > maxZ) maxZ = point.z;
    }
    const xs: number[] = latticeCuts(
      minX,
      maxX,
      rule.originX,
      rule.spacingX,
      rule.columns,
    );
    const zs: number[] = latticeCuts(
      minZ,
      maxZ,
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
  return cells.length === 0
    ? beside()
    : finish(tessellatePolygons(surface, cells));

  function beside(): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    const out = refuseGeometry(
      "surface",
      "The footprint lies beside everything that the height rule covers, so nothing is drawn.",
      {
        path: "$input.height",
        value: surface.height.kind,
        expected: "A height rule that covers the footprint",
        fix: "Move the footprint into the extent of the rule.",
      },
    );
    return regionErrors.length === 0
      ? out
      : { success: false, value: null, errors: [...regionErrors, ...out.errors] };
  }
}

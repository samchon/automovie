import {
  type IAutoMovieHeightSurface,
  type IAutoMoviePropSupportFace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineSpace } from "../../space/index";
import { readSurfaceGround } from "../../space/internal/readSurfaceGround";
import { modelRestParts } from "./modelRestParts";

/*
 * The faces a staged model offers to rest things on and to hang things from,
 * read from its realized part triangles.
 *
 * The parts come from modelRestParts in model space, so a caller realizes a
 * model once and reads it here under every staged transform it appears at. A
 * triangle is judged after the transform: it is upward when its outward unit
 * normal has a world Y component of at least 0.95, and downward when that
 * component is at most -0.95, the steepness Pascal Editor's surface compiler
 * takes as a top. Outward follows the authored counter-clockwise winding,
 * reversed when the part's own transform or the staged transform mirrors it, as
 * a renderer reverses its front face. A triangle without area offers nothing.
 *
 * Within one part, triangles of one orientation are coplanar when their plane
 * offsets from the world origin and every vertex's distance from the group's
 * plane lie within the tolerance, and coplanar triangles form one face. Its
 * plan region is the convex hull of
 * the group's vertices projected to the ground plan, and its height rule is
 * that plane. The hull bridges the gaps between coplanar triangles of one
 * part, such as the slats of one bench seat, so a prop over a gap between
 * slats reads as resting on them; separate parts never share a face. Faces are
 * ordered by part index, then by height at the hull's first vertex, then by
 * that vertex's X and Z, so the result does not depend on triangle order.
 *
 * Pascal Editor (`pascalorg/editor` at `d1a23f1`, MIT License, Copyright (c)
 * 2026 Pascal Group Inc.), `packages/geometry-script/src/compile.ts#L573-L651`,
 * compiles upward faces into per-part convex hulls the same way. Its 0.04 m²
 * minimum area and 32-surface cap are not adopted, because a small prop can rest
 * on a small face.
 */
export function modelRestFaces(
  parts: readonly modelRestParts.IPart[],
  matrix: readonly number[],
  tolerance: number,
): modelRestFaces.IFaces {
  const upward: IAutoMoviePropSupportFace[] = [];
  const downward: IAutoMoviePropSupportFace[] = [];
  const mirrored: boolean = determinant(matrix) < 0;
  for (const part of parts) {
    const points: IAutoMovieVector3[] = part.points.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineMatrix4.transformPoint(matrix, point),
    );
    const flip: boolean = part.mirrored !== mirrored;
    const up: ITriangle[] = [];
    const down: ITriangle[] = [];
    const count: number =
      part.indices === null
        ? Math.floor(points.length / 3)
        : Math.floor(part.indices.length / 3);
    for (let index: number = 0; index < count; ++index) {
      const a: IAutoMovieVector3 =
        points[part.indices === null ? 3 * index : part.indices[3 * index]!]!;
      const b: IAutoMovieVector3 =
        points[
          part.indices === null ? 3 * index + 1 : part.indices[3 * index + 1]!
        ]!;
      const c: IAutoMovieVector3 =
        points[
          part.indices === null ? 3 * index + 2 : part.indices[3 * index + 2]!
        ]!;
      const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(b, a),
        AutoMovieEngineVector3.subtract(c, a),
      );
      const length: number = AutoMovieEngineVector3.length(cross);
      if (length === 0) continue;
      const sign: number = flip ? -1 : 1;
      const normal: IAutoMovieVector3 = {
        x: (sign * cross.x) / length,
        y: (sign * cross.y) / length,
        z: (sign * cross.z) / length,
      };
      const triangle: ITriangle = {
        normal,
        offset: AutoMovieEngineVector3.dot(normal, a),
        vertices: [a, b, c],
      };
      if (normal.y >= STEEPNESS) up.push(triangle);
      else if (normal.y <= -STEEPNESS) down.push(triangle);
    }
    upward.push(...partFaces(up, tolerance));
    downward.push(...partFaces(down, tolerance));
  }
  return { upward, downward };
}

/*
 * The record modelRestFaces returns.
 */
export namespace modelRestFaces {
  /*
   * The upward and downward faces of one staged model, each in face order.
   */
  export interface IFaces {
    /*
     * Faces a piece can rest on: their outward normals point up.
     */
    upward: IAutoMoviePropSupportFace[];

    /*
     * Faces a piece can hang from: their outward normals point down.
     */
    downward: IAutoMoviePropSupportFace[];
  }
}

/*
 * The least world-Y component of a unit normal that makes a face a top, and its
 * negative an underside.
 */
const STEEPNESS: number = 0.95;

/*
 * One placed triangle with its outward unit normal and plane offset.
 */
interface ITriangle {
  /*
   * Outward unit normal in world.
   */
  normal: IAutoMovieVector3;

  /*
   * The plane's signed distance from the world origin along the normal.
   */
  offset: number;

  /*
   * The triangle's three vertices in world metres.
   */
  vertices: IAutoMovieVector3[];
}

/*
 * One part's triangles of one orientation grouped into coplanar faces, in face
 * order.
 */
function partFaces(
  triangles: ITriangle[],
  tolerance: number,
): IAutoMoviePropSupportFace[] {
  // A canonical triangle order first, so the groups the greedy pass seeds do
  // not depend on the order the mesh lists its triangles in. Seeds then arrive
  // in ascending offset, and a group whose offset lies more than the tolerance
  // below the triangle's cannot take it, so the backward scan stops there and a
  // terrain-sized mesh of distinct planes stays linear rather than quadratic.
  triangles.sort(compareTriangles);
  const groups: IGroup[] = [];
  for (const triangle of triangles) {
    let group: IGroup | undefined;
    for (let index: number = groups.length - 1; index >= 0; --index) {
      const candidate: IGroup = groups[index]!;
      if (candidate.offset < triangle.offset - tolerance) break;
      if (
        triangle.vertices.every(
          (vertex: IAutoMovieVector3): boolean =>
            Math.abs(
              AutoMovieEngineVector3.dot(candidate.normal, vertex) -
                candidate.offset,
            ) <= tolerance,
        )
      ) {
        group = candidate;
        break;
      }
    }
    if (group === undefined)
      groups.push({
        normal: triangle.normal,
        offset: triangle.offset,
        points: [...triangle.vertices],
      });
    else group.points.push(...triangle.vertices);
  }
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return groups
    .map((group: IGroup): IOrderedFace => {
      const hull: IAutoMovieVector3[] = hullOf(group.points);
      const height: IAutoMovieHeightSurface = {
        height: {
          kind: "plane",
          originHeight: group.offset / group.normal.y,
          slopeX: -group.normal.x / group.normal.y,
          slopeZ: -group.normal.z / group.normal.y,
        },
      };
      return {
        first: hull[0]!,
        level: readSurfaceGround.prepareSurfaceGround(height)(hull[0]!.x, hull[0]!.z),
        face: {
          polygon: {
            outer: AutoMovieEngineSpace.footprintRing(hull),
            holes: [],
          },
          height,
        },
      };
    })
    .sort(
      (a: IOrderedFace, b: IOrderedFace): number =>
        a.level - b.level || a.first.x - b.first.x || a.first.z - b.first.z,
    )
    .map((entry: IOrderedFace): IAutoMoviePropSupportFace => entry.face);
}

/*
 * One coplanar group: the plane its first triangle seeded and every vertex
 * that joined it.
 */
interface IGroup {
  /*
   * The seed triangle's outward unit normal.
   */
  normal: IAutoMovieVector3;

  /*
   * The seed triangle's plane offset.
   */
  offset: number;

  /*
   * Every vertex of the group's triangles in world metres.
   */
  points: IAutoMovieVector3[];
}

/*
 * One face with the keys it is ordered by.
 */
interface IOrderedFace {
  /*
   * The hull's first vertex.
   */
  first: IAutoMovieVector3;

  /*
   * The face's height at that vertex.
   */
  level: number;

  /*
   * The face.
   */
  face: IAutoMoviePropSupportFace;
}

/*
 * Order triangles by plane offset, then normal, then vertex coordinates.
 */
function compareTriangles(a: ITriangle, b: ITriangle): number {
  const keys: number[] = [
    a.offset - b.offset,
    a.normal.x - b.normal.x,
    a.normal.z - b.normal.z,
    ...a.vertices.flatMap(
      (vertex: IAutoMovieVector3, index: number): number[] => [
        vertex.x - b.vertices[index]!.x,
        vertex.y - b.vertices[index]!.y,
        vertex.z - b.vertices[index]!.z,
      ],
    ),
  ];
  return keys.find((key: number): boolean => key !== 0) ?? 0;
}

/*
 * The determinant of a column-major affine matrix's linear part; negative when
 * it mirrors.
 */
function determinant(m: readonly number[]): number {
  return (
    m[0]! * (m[5]! * m[10]! - m[9]! * m[6]!) -
    m[4]! * (m[1]! * m[10]! - m[9]! * m[2]!) +
    m[8]! * (m[1]! * m[6]! - m[5]! * m[2]!)
  );
}

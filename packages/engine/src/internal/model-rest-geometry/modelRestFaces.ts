import type {
  IAutoMoviePropSupportFace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { determinantOfRows } from "../matrix/matrix3/determinantOfRows";
import { transformPoint } from "../matrix/matrix4";
import {
  cross as crossVector3,
  dot,
  length as lengthVector3,
  subtract,
} from "../vectors/vector3";
import type { IModelRestFaces } from "./IModelRestFaces";
import type { IModelRestPart } from "./IModelRestPart";
import type { ITriangle } from "./ITriangle";
import { STEEPNESS } from "./STEEPNESS";
import { partFaces } from "./partFaces";

/**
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
  parts: readonly IModelRestPart[],
  matrix: readonly number[],
  tolerance: number,
): IModelRestFaces {
  const upward: IAutoMoviePropSupportFace[] = [];
  const downward: IAutoMoviePropSupportFace[] = [];
  const mirrored: boolean =
    determinantOfRows([
      [matrix[0]!, matrix[4]!, matrix[8]!],
      [matrix[1]!, matrix[5]!, matrix[9]!],
      [matrix[2]!, matrix[6]!, matrix[10]!],
    ]) < 0;
  for (const part of parts) {
    const points: IAutoMovieVector3[] = part.points.map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        transformPoint(matrix, point),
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
      const cross: IAutoMovieVector3 = crossVector3(
        subtract(b, a),
        subtract(c, a),
      );
      const length: number = lengthVector3(cross);
      if (length === 0) continue;
      const sign: number = flip ? -1 : 1;
      const normal: IAutoMovieVector3 = {
        x: (sign * cross.x) / length,
        y: (sign * cross.y) / length,
        z: (sign * cross.z) / length,
      };
      const triangle: ITriangle = {
        normal,
        offset: dot(normal, a),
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

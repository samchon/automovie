import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  addMotionKeyFractions as add,
  toMotionKeyFraction as fraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ITraveller } from "./ITraveller";
import { rotateFractions } from "./rotateFractions";

/**
 * Place the vertices of a convex core, keeping a box or segment's local
 * dimensions separate from its offset until both turns have been applied.
 * A mesh supplies its triangles to the surface search separately.
 */
export function placedHull(
  solid: ITraveller.ISolid,
  rotation: IAutoMovieQuaternion,
  origin: readonly IMotionKeyFraction[] | null,
): readonly IMotionKeyFraction[] | null {
  const core = solid.body.cores?.[0];
  if (core === undefined) return null;
  const result: IMotionKeyFraction[] = [];
  const shape: ITraveller.ISolid["source"] = solid.source;
  if (shape.kind === "box" || shape.kind === "capsule") {
    const { position, rotation: local } = shape.transform;
    const offset: IMotionKeyFraction[] = [position.x, position.y, position.z].map(fraction);
    const size: readonly number[] = shape.kind === "box"
      ? [shape.halfExtents.x, shape.halfExtents.y, shape.halfExtents.z]
      : [0, shape.halfLength, 0];
    const corners: number = shape.kind === "box" ? 8 : 2;
    for (let corner: number = 0; corner < corners; ++corner) {
      const signs: number = shape.kind === "box" ? corner : 2 * corner;
      const point: IMotionKeyFraction[] = size.map((width, i) => fraction(signs & (1 << i) ? width : -width));
      push(rotateFractions(local, point, false).map((value, i) => add(offset[i]!, value)));
    }
  } else {
    const vertices: Float64Array = core.disc?.outer.vertices ?? core.vertices;
    for (let i: number = 0; i < vertices.length; i += 3)
      push([fraction(vertices[i]!), fraction(vertices[i + 1]!), fraction(vertices[i + 2]!)]);
  }
  return result;

  function push(point: readonly IMotionKeyFraction[]): void {
    const turned: readonly IMotionKeyFraction[] = rotateFractions(rotation, point, false);
    for (let i: number = 0; i < 3; ++i)
      result.push(origin ? add(origin[i]!, turned[i]!) : turned[i]!);
  }
}

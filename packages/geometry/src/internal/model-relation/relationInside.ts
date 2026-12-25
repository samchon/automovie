import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import type { IRelationCarrier } from "./IRelationCarrier";
import type { IRelationMiss } from "./IRelationMiss";
import type { IRelationPlaced } from "./IRelationPlaced";
import { relationMetres } from "./relationMetres";

/**
 * Measure how far things reach out of a convex body.
 *
 * Both are convex, so the corners of the thing decide. Against a face the
 * excess is the least move along its normal that brings the thing back.
 *
 * @param placed The thing's solids in the body's frame at rest.
 */
export function relationInside(
  carrier: IRelationCarrier, placed: readonly IRelationPlaced[], margin: number,
): IRelationMiss {
  const { faces, radius, points } = carrier;
  if (!faces.length && (!radius || points.length > 2))
    throw new RangeError("A part holds things as one solid with a volume");
  let out: number = -Infinity;
  for (const body of placed)
    for (const point of body.points)
      out =
      Math.max(out, depth(point) + body.radius - radius);
  return {
    missing: out + margin,
    reason: out > 0
      ? `reaches ${relationMetres(out)} out of`
      : `lies ${relationMetres(-out)} under the surface of`,
  };

  /** Signed distance of a point from the ungrown body, negative inside. */
  function depth(point: IAutoMovieVector3): number {
    if (faces.length) {
      let most: number = -Infinity;
      for (const { normal, offset } of faces)
        most =
        Math.max(most, dot(normal, point) - offset);
      return most;
    }
    // A ball has one point and a capsule the two ends of its axis.
    const start: IAutoMovieVector3 = points[0]!;
    const axis: IAutoMovieVector3 = subtract(points.at(-1)!, start);
    const square: number = dot(axis, axis);
    const share: number = square
      ? Math.min(1, Math.max(0, dot(subtract(point, start), axis) / square))
      : 0;
    return distance(point, addScaled(start, axis, share));
  }
}

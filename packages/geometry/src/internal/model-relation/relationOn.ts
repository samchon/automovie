import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { IRelationCarrier } from "./IRelationCarrier";
import type { IRelationMiss } from "./IRelationMiss";
import type { IRelationPlaced } from "./IRelationPlaced";
import { relationMetres } from "./relationMetres";

/**
 * Measure how far a thing is from resting wholly on one face of a convex body.
 *
 * On a face the thing misses the larger of two distances: the one between its
 * lowest points and the face's plane, and the one by which those points reach
 * over the face's edge. The face that misses least answers.
 *
 * @param placed The thing's solids in the body's frame at rest.
 * @param near Metres within which two heights are one.
 */
export function relationOn(
  carrier: IRelationCarrier, placed: readonly IRelationPlaced[], margin: number, near: number,
): IRelationMiss {
  if (carrier.radius || !carrier.faces.length)
    throw new RangeError("A round or flat part has no face to rest on");
  let best: IRelationMiss | undefined;
  for (const face of carrier.faces) {
    const miss: IRelationMiss = measure(face);
    if (!best || miss.missing < best.missing) best = miss;
  }
  return best!;

  function measure(
    { normal, offset, loop }: IAutoMoviePhysicalHullFaces.IFace,
  ): IRelationMiss {
    let height: number = Infinity;
    for (const { points, radius } of placed)
      for (const point of points)
        height =
        Math.min(height, dot(normal, point) - offset - radius);
    let over: number = -Infinity;
    for (const [i, corner] of loop.entries()) {
      const outward: IAutoMovieVector3 = normalize(
        cross(subtract(loop[(i + 1) % loop.length]!, corner), normal),
      );
      for (const { points, radius } of placed)
        for (const point of points)
          if (dot(normal, point) - offset - radius <= height + near)
            over = Math.max(over, dot(outward, subtract(point, corner)));
    }
    const apart: number = Math.abs(height);
    if (apart > Math.max(near, over + margin)) return {
      missing: apart,
      reason: height > 0 ? `stands ${relationMetres(apart)} off` : `enters ${relationMetres(apart)} into`,
    };
    return {
      missing: over + margin,
      reason: over > 0
        ? `reaches ${relationMetres(over)} over the edge of a face of`
        : `lies ${relationMetres(-over)} within the edge of a face of`,
    };
  }
}

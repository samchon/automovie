import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { HUMAN_GROUP_SHAPES_PER_RANGE as SHAPES_PER_RANGE } from "./HUMAN_GROUP_SHAPES_PER_RANGE";
import type { IHumanGroupShape } from "./IHumanGroupShape";
import type { IHumanGroupShapeRange } from "./IHumanGroupShapeRange";
import { finiteHumanGroupBounds } from "./finiteHumanGroupBounds";

/**
 * Keep adjacent shapes together so a bound cannot reorder material witnesses.
 *
 * Each range carries the union of its shapes' boxes (box2d 4f5245d,
 * include/box2d/math_functions.h, `b2AABB_Union`, in three axes). A margin
 * read skips a range whose union lies farther than the margin already found,
 * the volume culling of bullet3 d3afe76,
 * src/BulletCollision/BroadphaseCollision/btDbvt.h, `btDbvt::collideTV`, kept
 * one level deep and in declaration order.
 */
export function prepareGroupContactShapeRanges(
  shapes: readonly Pick<IHumanGroupShape, "bounds">[],
): readonly IHumanGroupShapeRange[] {
  const ranges: IHumanGroupShapeRange[] = [];
  for (let start: number = 0; start < shapes.length; start += SHAPES_PER_RANGE) {
    const end: number = Math.min(start + SHAPES_PER_RANGE, shapes.length);
    let bounds: IAutoMoviePhysicalShapeBounds.IResult | undefined = end - start > 1
      ? finiteHumanGroupBounds(shapes[start]!.bounds)
      : undefined;
    for (let i: number = start + 1; i < end && bounds !== undefined; ++i) {
      const next: IAutoMoviePhysicalShapeBounds.IResult | undefined = finiteHumanGroupBounds(
        shapes[i]!.bounds,
      );
      bounds = next === undefined ? undefined : {
        min: {
          x: Math.min(bounds.min.x, next.min.x),
          y: Math.min(bounds.min.y, next.min.y),
          z: Math.min(bounds.min.z, next.min.z),
        },
        max: {
          x: Math.max(bounds.max.x, next.max.x),
          y: Math.max(bounds.max.y, next.max.y),
          z: Math.max(bounds.max.z, next.max.z),
        },
      };
    }
    ranges.push({ start, end, bounds });
  }
  return ranges;
}

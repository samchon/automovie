import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILaidSheet } from "./ILaidSheet";
import type { ISheetForm } from "./ISheetForm";
import { flatOf } from "./flatOf";
import { metPoints } from "./metPoints";

/**
 * List the points of a sheet by which a flat convex shape holds it: the corners of every
 * triangle that the shape touches.
 *
 * A sheet of one flat piece is brought squarely to the shape. On a sheet that goes round a
 * space, a piece is touched only by what of the shape lies within the thickness of its plane,
 * so a ring at the mouth of a bag holds the rim all around and not the side opposite.
 *
 * A shape beside the sheet touches none. Then the point nearest to each of its corners
 * holds, as at the rim to which a handle is sewn.
 *
 * @param shape Its corners around once, in the frame of the sheet. One is a point and two
 *   are a line.
 */
export function heldPoints(
  { points, pieces }: Pick<ILaidSheet, "points" | "pieces">,
  shape: readonly IAutoMovieVector3[],
): readonly number[] {
  const bent: boolean = pieces.length > 1;
  const held: Set<number> = new Set(pieces.flatMap(({ form, triangles }): readonly number[] => {
    const near: readonly IAutoMovieVector3[] = bent ? within(form, shape) : shape;
    return near.length === 0 ? [] : [...metPoints(
      points.map((point) => flatOf(form, point)),
      triangles,
      AutoMovieGeometryMath.prepareConvexHull2D()(near.map((corner) => flatOf(form, corner))),
    )];
  }));
  if (held.size === 0)
    for (const corner of shape) {
      const [{ form }] = pieces as readonly [ILaidSheet["pieces"][number]];
      const distances: readonly number[] = points.map((point) => bent
        ? AutoMovieGeometryVector3.distance(point, corner)
        : AutoMovieGeometryVector3.distance(flatOf(form, point), flatOf(form, corner)));
      held.add(distances.reduce((best, one, index) => one < distances[best]! ? index : best, 0));
    }
  return [...held].sort((a, b) => a - b);
}

/** Cut off what of a convex shape lies farther from the plane of a piece than its thickness. */
function within(
  { origin, along, across, thickness }: ISheetForm,
  shape: readonly IAutoMovieVector3[],
): readonly IAutoMovieVector3[] {
  const out: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(across, along);
  return [1, -1].reduce<readonly IAutoMovieVector3[]>((left, side) => {
    const room = (point: IAutoMovieVector3): number =>
      thickness - side * AutoMovieGeometryVector3.dot(out, AutoMovieGeometryVector3.subtract(point, origin));
    return left.flatMap((from, index): readonly IAutoMovieVector3[] => {
      const to: IAutoMovieVector3 = left[(index + 1) % left.length]!;
      const [a, b] = [room(from), room(to)];
      const kept: readonly IAutoMovieVector3[] = a >= 0 ? [from] : [];
      return a * b < 0
        ? [...kept, AutoMovieGeometryVector3.addScaled(from, AutoMovieGeometryVector3.subtract(to, from), a / (a - b))]
        : kept;
    });
  }, shape);
}

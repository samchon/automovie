import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import type { ISheetForm } from "./ISheetForm";
import { flatOf } from "./flatOf";
import { metPoints } from "./metPoints";

/**
 * List the sorted vertex indices of a laid sheet held by a flat convex shape: the corners of
 * every triangle the shape touches.
 *
 * A single-piece flat sheet projects the whole shape onto its plane. On a multi-piece surface,
 * each piece is tested only against the slab of the shape within that piece's thickness. When
 * the shape touches no triangle, the vertex nearest to each corner of the shape holds.
 *
 * @param sheet Laid sheet surface in its root frame.
 * @param shape Corners of the holding convex shape around once, in the sheet's frame.
 */
export function heldPoints(
  { points, pieces }: ILaidSheetSurface,
  shape: readonly IAutoMovieVector3[],
): readonly number[] {
  const bent: boolean = pieces.length > 1;
  const held: Set<number> = new Set(
    pieces.flatMap((
      { form, triangles }: ILaidSheetPiece,
    ): readonly number[] => {
      const near: readonly IAutoMovieVector3[] = bent
        ? within(form, shape)
        : shape;
      return near.length === 0
        ? []
        : [
            ...metPoints(
              points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
                flatOf(form, point),
              ),
              triangles,
              prepareConvexHull2D()(
                near.map((corner: IAutoMovieVector3): IAutoMovieVector3 =>
                  flatOf(form, corner),
                ),
              ),
            ),
          ];
    }),
  );
  if (held.size === 0 && pieces.length > 0)
    for (const corner of shape) {
      const { form }: ILaidSheetPiece = pieces[0]!;
      const distances: readonly number[] = points.map(
        (point: IAutoMovieVector3): number =>
          bent
            ? AutoMovieGeometryVector3.distance(point, corner)
            : AutoMovieGeometryVector3.distance(
                flatOf(form, point),
                flatOf(form, corner),
              ),
      );
      held.add(
        distances.reduce(
          (best: number, one: number, index: number): number =>
            one < distances[best]! ? index : best,
          0,
        ),
      );
    }
  return [...held].sort((a: number, b: number): number => a - b);
}

/** Clip a convex polygon to the slab within `thickness` of a sheet form's middle plane. */
function within(
  { origin, along, across, thickness }: ISheetForm,
  shape: readonly IAutoMovieVector3[],
): readonly IAutoMovieVector3[] {
  const out: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(across, along);
  return [1, -1].reduce<readonly IAutoMovieVector3[]>(
    (
      left: readonly IAutoMovieVector3[],
      side: number,
    ): readonly IAutoMovieVector3[] => {
      const room = (point: IAutoMovieVector3): number =>
        thickness -
        side *
          AutoMovieGeometryVector3.dot(
            out,
            AutoMovieGeometryVector3.subtract(point, origin),
          );
      return left.flatMap(
        (
          from: IAutoMovieVector3,
          index: number,
        ): readonly IAutoMovieVector3[] => {
          const to: IAutoMovieVector3 = left[(index + 1) % left.length]!;
          const a: number = room(from);
          const b: number = room(to);
          const kept: readonly IAutoMovieVector3[] = a >= 0 ? [from] : [];
          return a * b < 0
            ? [
                ...kept,
                AutoMovieGeometryVector3.addScaled(
                  from,
                  AutoMovieGeometryVector3.subtract(to, from),
                  a / (a - b),
                ),
              ]
            : kept;
        },
      );
    },
    shape,
  );
}

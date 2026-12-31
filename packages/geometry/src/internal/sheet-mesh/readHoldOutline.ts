import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { cross, distance, dot, subtract } from "../vectors/vector3";
import type { ISheetForm } from "./ISheetForm";
import { clipToSheetSlab } from "./clipToSheetSlab";
import { flatOf } from "./flatOf";

/**
 * Read a holding shape in the plane of one sheet form: no point where it passes the form by, one
 * for a point, the two ends of a line, or the corners of an area.
 *
 * On a flat sheet the whole shape is laid on the plane. On a bent one the part within the thickness
 * of the form counts. Where that part runs through the plane rather than along it, it holds the line
 * on which it crosses the plane, and not the band it covers in the thickness.
 *
 * @param bent Whether the sheet has other forms.
 * @param width Breadth in metres up to which a shape is a line, and length up to which it is a point.
 * @param rounding Metres by which the rounding of the coordinates can lift a place off the plane.
 */
export function readHoldOutline(
  form: ISheetForm,
  shape: readonly IAutoMovieVector3[],
  bent: boolean,
  width: number,
  rounding: number,
): readonly IAutoMovieVector3[] {
  const outline: readonly IAutoMovieVector3[] = prepareConvexHull2D()(
    (bent ? crossing(form, shape, rounding) : shape).map(
      (corner: IAutoMovieVector3): IAutoMovieVector3 => flatOf(form, corner),
    ),
  );
  if (outline.length === 0) return [];
  const from: IAutoMovieVector3 = farthest(outline, outline[0]!);
  const to: IAutoMovieVector3 = farthest(outline, from);
  const long: number = distance(from, to);
  if (long <= width) return [from];
  const beside = ({ x, z }: IAutoMovieVector3): number =>
    Math.abs((to.x - from.x) * (z - from.z) - (to.z - from.z) * (x - from.x)) /
    long;
  return outline.every((corner: IAutoMovieVector3): boolean => beside(corner) <= width)
    ? [from, to]
    : outline;
}

function crossing(
  form: ISheetForm,
  shape: readonly IAutoMovieVector3[],
  rounding: number,
): readonly IAutoMovieVector3[] {
  const near: readonly IAutoMovieVector3[] = clipToSheetSlab(
    form,
    shape,
    form.thickness,
  );
  const out: IAutoMovieVector3 = cross(form.across, form.along);
  const depths: readonly number[] = near.map(
    (corner: IAutoMovieVector3): number => dot(out, subtract(corner, form.origin)),
  );
  // A shape along the plane spans its unevenness, and one through it reaches a face of the slab.
  if (Math.max(...depths) - Math.min(...depths) <= form.thickness / 2) return near;
  const cut: readonly IAutoMovieVector3[] = clipToSheetSlab(form, shape, rounding);
  return cut.length > 0 ? cut : near;
}

function farthest(
  places: readonly IAutoMovieVector3[],
  from: IAutoMovieVector3,
): IAutoMovieVector3 {
  return places.reduce(
    (best: IAutoMovieVector3, one: IAutoMovieVector3): IAutoMovieVector3 =>
      distance(one, from) > distance(best, from) ? one : best,
  );
}

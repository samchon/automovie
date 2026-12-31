import { AutoMovieGeometryPlanarGeometry } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";

const PLANE = {
  left: { x: 1, y: 0, z: 0 },
  front: { x: 0, y: 0, z: 1 },
  up: { x: 0, y: 1, z: 0 },
};

/**
 * Outer supports of the level section at the side neck points, in millimetres.
 * Both sketches can enclose the axis before joining. The longer jaw contour
 * need not carry either side, and a detached arm cannot carry one.
 */
export function findHumanNeckSection(
  cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[],
  center: IAutoMovieVector3,
): { levels: IHumanSkinContour[]; left: IAutoMovieVector3; right: IAutoMovieVector3 } {
  const outlines = cut(center, PLANE.up);
  const levels = outlines.filter((contour) => {
    const tape = findHumanSkinTape([contour], center, PLANE);
    return tape && AutoMovieGeometryPlanarGeometry.placeInRing({ x: 0, y: 0 }, tape.hull) > 0;
  });
  if (!levels.length) {
    const nearest = findHumanSkinTape(outlines, center, PLANE);
    if (!nearest) throw new Error(`No neck skin at ${JSON.stringify(center)}.`);
    levels.push(nearest.contour);
  }
  let left = levels[0]!.points[0]!;
  let right = left;
  for (const { points } of levels) for (const point of points) {
    if (point.x > left.x) left = point;
    if (point.x < right.x) right = point;
  }
  return { levels, left, right };
}

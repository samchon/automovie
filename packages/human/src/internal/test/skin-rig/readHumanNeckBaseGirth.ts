import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import type { IHumanSkinTape } from "../../garment-wearer/IHumanSkinTape";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";

const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Tape in the plane over the back neck point and both side neck points, run on to the
 * front of the neck, as `IAutoMovieHumanBodyAnatomy.neckBaseCircumference` states it.
 *
 * The plane falls towards the front, so it can cut the shoulders beside the neck. The
 * tape takes no skin farther out than the side neck points.
 *
 * @param neckBack Skin at cervicale, in millimetres: left, up and forward.
 * @param sideNeckCenter Any point inside the neck at the height of the side neck points.
 */
export function readHumanNeckBaseGirth({ cut, neckBack, sideNeckCenter }: {
  readonly cut: (point: IAutoMovieVector3, normal: IAutoMovieVector3) => IHumanSkinContour[];
  readonly neckBack: IAutoMovieVector3;
  readonly sideNeckCenter: IAutoMovieVector3;
}): number {
  const level: IHumanSkinTape | null = findHumanSkinTape(cut(sideNeckCenter, UP), sideNeckCenter, { left: LEFT, front: FRONT, up: UP });
  if (level === null) throw new Error(`No neck skin at ${JSON.stringify(sideNeckCenter)}.`);
  const { points } = level.contour;
  const left: IAutoMovieVector3 = points.reduce((far, one) => (one.x > far.x ? one : far));
  const right: IAutoMovieVector3 = points.reduce((far, one) => (one.x < far.x ? one : far));
  const middle: IAutoMovieVector3 = V.scale(V.add(left, right), 0.5);
  const front: IAutoMovieVector3 = V.normalize(V.subtract({ ...middle, x: neckBack.x }, neckBack));
  const up: IAutoMovieVector3 = V.normalize(V.cross(front, LEFT));
  const skin: IAutoMovieVector3[] = cut(neckBack, up).flatMap((contour) => contour.points)
    .filter((point) => point.x <= left.x && point.x >= right.x && V.dot(V.subtract(point, neckBack), front) >= 0);
  return findHumanSkinTape(
    [{ points: [neckBack, left, right, ...skin], chords: [], faces: [] }], middle, { left: LEFT, front, up },
  )!.girth;
}

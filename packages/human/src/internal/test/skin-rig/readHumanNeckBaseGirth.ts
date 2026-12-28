import { AutoMovieGeometryPlanarGeometry as Planar, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import type { IHumanSkinTape } from "../../garment-wearer/IHumanSkinTape";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";

const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FRONT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
/**
 * Skin this near to the farthest is as far out for a tailor, in millimetres. The side of a neck is so flat that
 * the farthest corner of a face may lie some millimetres before or behind its middle, and the tape's plane turns with it.
 */
const FLAT: number = 0.5;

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
}): {
  readonly girth: number;
  readonly middle: IAutoMovieVector3;
  readonly left: IAutoMovieVector3;
  readonly right: IAutoMovieVector3;
  readonly included: number;
} {
  // Both parts can surround the neck before the join. The jaw can
  // have a longer perimeter while the trunk still supports the sides.
  const outlines = cut(sideNeckCenter, UP);
  const plane = { left: LEFT, front: FRONT, up: UP };
  const levels = outlines.filter((contour) => {
    const tape: IHumanSkinTape | null = findHumanSkinTape([contour], sideNeckCenter, plane);
    return tape && Planar.placeInRing({ x: 0, y: 0 }, tape.hull) > 0;
  });
  if (!levels.length) {
    const nearest = findHumanSkinTape(outlines, sideNeckCenter, plane);
    if (!nearest) throw new Error(`No neck skin at ${JSON.stringify(sideNeckCenter)}.`);
    levels.push(nearest.contour);
  }
  const points = levels.flatMap((contour) => contour.points);
  /** The side neck point of one side, in the middle of the stretch that lies as far out. */
  const sideOf = (way: 1 | -1): IAutoMovieVector3 => {
    const far: IAutoMovieVector3 = points.reduce((most, one) => (way * one.x > way * most.x ? one : most));
    const inner: number = far.x - way * FLAT;
    const ends: number[] = levels.flatMap((ring) => ring.chords.flatMap(([i, k]) => {
      const a = ring.points[i]!;
      const b = ring.points[k]!;
      return (a.x < inner) === (b.x < inner) ? [] : [a.z + (b.z - a.z) * (inner - a.x) / (b.x - a.x)];
    }));
    return { ...far, z: (Math.min(...ends) + Math.max(...ends)) / 2 };
  };
  const [left, right]: [IAutoMovieVector3, IAutoMovieVector3] = [sideOf(1), sideOf(-1)];
  const middle: IAutoMovieVector3 = V.scale(V.add(left, right), 0.5);
  const front: IAutoMovieVector3 = V.normalize(V.subtract({ ...middle, x: neckBack.x }, neckBack));
  const up: IAutoMovieVector3 = V.normalize(V.cross(front, LEFT));
  const skin: IAutoMovieVector3[] = cut(neckBack, up).flatMap((contour) => contour.points)
    .filter((point) => point.x <= left.x && point.x >= right.x && V.dot(V.subtract(point, neckBack), front) >= 0);
  const girth: number = findHumanSkinTape(
    [{ points: [neckBack, left, right, ...skin], chords: [], faces: [] }], middle, { left: LEFT, front, up },
  )!.girth;
  return { girth, middle, left, right, included: skin.length };
}

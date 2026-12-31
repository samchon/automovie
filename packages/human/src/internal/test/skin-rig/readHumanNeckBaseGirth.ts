import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { findHumanNeckSection } from "./findHumanNeckSection";

const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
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
  /** The bust tape leaves the actual support, before centring the flat. */
  readonly support: IAutoMovieVector3;
  readonly included: number;
} {
  const { levels, left: support, right: opposite } = findHumanNeckSection(cut, sideNeckCenter);
  /** The side neck point of one side, in the middle of the stretch that lies as far out. */
  const sideOf = (way: 1 | -1): IAutoMovieVector3 => {
    const far: IAutoMovieVector3 = way === 1 ? support : opposite;
    const inner: number = far.x - way * FLAT;
    const ends: number[] = levels.flatMap((ring) => ring.chords.flatMap(([i, k]) => {
      const a = ring.points[i]!;
      const b = ring.points[k]!;
      return (a.x < inner) === (b.x < inner) ? [] : [a.z + (b.z - a.z) * (inner - a.x) / (b.x - a.x)];
    }));
    return { ...far, z: (Math.min(...ends) + Math.max(...ends)) / 2 };
  };
  const [left, right]: [IAutoMovieVector3, IAutoMovieVector3] = [sideOf(1), sideOf(-1)];
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(left, right), 0.5);
  const front: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract({ ...middle, x: neckBack.x }, neckBack));
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(front, LEFT));
  const skin: IAutoMovieVector3[] = cut(neckBack, up).flatMap((contour) => contour.points)
    .filter((point) => point.x <= left.x && point.x >= right.x && AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, neckBack), front) >= 0);
  const girth: number = findHumanSkinTape(
    [{ points: [neckBack, left, right, ...skin], chords: [], faces: [] }], middle, { left: LEFT, front, up },
  )!.girth;
  return { girth, middle, left, right, support, included: skin.length };
}

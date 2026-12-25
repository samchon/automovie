import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICordCourse } from "./ICordCourse";

/**
 * Read the cross section of a bar from the corners of one of its end faces, brought along the bar
 * into a plane square to it. A face that a mitre leans has the section of the bar that way.
 *
 * A bar resists bending as the second moment of area of its section. Where that is not alike
 * in all directions the section is flat, and its thin side faces the way of the least moment.
 *
 * @param way Unit direction of the bar.
 * @returns `null` where the face has no area.
 */
export function cordSection(
  face: readonly IAutoMovieVector3[],
  way: IAutoMovieVector3,
): ICordSection | null {
  const slightest: number = Math.min(Math.abs(way.x), Math.abs(way.y), Math.abs(way.z));
  const side: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.cross(way,
    Math.abs(way.x) === slightest
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(way.y) === slightest ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 }));
  const other: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(way, side);
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(face);
  const outline: readonly IAutoMovieVector3[] = AutoMovieGeometryMath.prepareConvexHull2D()(face.map((corner) => {
    const own: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(corner, middle);
    return { x: AutoMovieGeometryVector3.dot(side, own), y: 0, z: AutoMovieGeometryVector3.dot(other, own) };
  }));
  let twice: number = 0;
  let [x, z, xx, zz, xz]: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const [index, a] of outline.entries()) {
    const b: IAutoMovieVector3 = outline[(index + 1) % outline.length]!;
    const cross: number = a.x * b.z - a.z * b.x;
    twice += cross;
    x += (cross * (a.x + b.x)) / 6;
    z += (cross * (a.z + b.z)) / 6;
    xx += (cross * (a.x * a.x + a.x * b.x + b.x * b.x)) / 12;
    zz += (cross * (a.z * a.z + a.z * b.z + b.z * b.z)) / 12;
    xz += (cross * (a.x * b.z + 2 * a.x * a.z + 2 * b.x * b.z + b.x * a.z)) / 24;
  }
  const area: number = twice / 2;
  if (outline.length < 3 || area === 0) return null;
  // Both the area and the moments have the sign of the way around, which their quotients lose.
  const wide: number = xx / area - (x / area) ** 2;
  const high: number = zz / area - (z / area) ** 2;
  const lean: number = xz / area - (x * z) / (area * area);
  const mean: number = (wide + high) / 2;
  const spread: number = AutoMovieGeometryMath.hypot((wide - high) / 2, lean);
  const least: number = mean - spread;
  if (least <= 0) return null;
  const radius: number = Math.max(...outline.map((corner) => AutoMovieGeometryMath.hypot(corner.x, corner.z)));
  if (spread <= EVEN * mean) return { radius, flat: null };
  const thin: readonly [number, number] = wide >= high ? [lean, least - wide] : [least - high, lean];
  const size: number = AutoMovieGeometryMath.hypot(thin[0], thin[1]);
  const heights: readonly number[] = outline.map((corner) => (thin[0] * corner.x + thin[1] * corner.z) / size);
  return {
    radius: Math.sqrt(Math.abs(area) / Math.PI),
    flat: {
      out: AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.scale(side, thin[0]),
        AutoMovieGeometryVector3.scale(other, thin[1]),
      )),
      thickness: Math.max(...heights) - Math.min(...heights),
      stiffer: (mean + spread) / least,
    },
  };
}

/** The cross section of a bar. */
interface ICordSection {
  /** Radius of a round cord of the same cross section, metres. */
  readonly radius: number;

  /** Its flat side, or `null` where it bends alike to all sides. */
  readonly flat: ICordCourse.ISide | null;
}

/**
 * The share of their mean by which the two moments of a round section may stand off it. A straight
 * sector of a ring of six and more is flatter than the ring by up to this much.
 */
const EVEN: number = 0.15;

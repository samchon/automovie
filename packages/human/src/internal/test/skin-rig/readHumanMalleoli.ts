import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Read the breadth between both ankle bones on a level section through the ankle joint.
 *
 * It lies between the outermost points of the two bones, which stand beside the joint. A high instep
 * reaches the same level far ahead of them and is broader, so the jaws take only what lies beside the
 * joint. They close on the least such breadth, whichever way the foot points.
 *
 * @param points Skin of the section, in millimetres.
 * @param joint Middle of the ankle joint.
 * @param record Receive the first winning angle and both jaw contacts on the original section.
 */
export function readHumanMalleoli(
  points: readonly IAutoMovieVector3[], joint: IAutoMovieVector3,
  record?: (degrees: number, low: IAutoMovieVector3, high: IAutoMovieVector3) => void,
): number {
  let least: number = Infinity;
  let direction: number = 0;
  let inner: IAutoMovieVector3 = joint;
  let outer: IAutoMovieVector3 = joint;
  for (let degrees: number = 0; degrees < 180; ++degrees) {
    const turn: number = degrees * Math.PI / 180;
    const [c, s]: [number, number] = [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
    let [low, high]: [number, number] = [0, 0];
    let first: IAutoMovieVector3 = joint;
    let last: IAutoMovieVector3 = joint;
    for (const point of points) {
      const { x, z } = point;
      const across: number = c * (x - joint.x) + s * (z - joint.z);
      const along: number = c * (z - joint.z) - s * (x - joint.x);
      if (Math.abs(along) > BESIDE * Math.abs(across)) continue;
      if (across < low) first = point;
      if (across > high) last = point;
      low = Math.min(low, across);
      high = Math.max(high, across);
    }
    if (high - low < least) {
      direction = degrees;
      inner = first;
      outer = last;
    }
    least = Math.min(least, high - low);
  }
  record?.(direction, inner, outer);
  return least;
}

/** ESTIMATE: half the width of an ankle bone from front to back, 14 mm, against its way from the middle of the joint, 36 mm. */
const BESIDE: number = 0.4;

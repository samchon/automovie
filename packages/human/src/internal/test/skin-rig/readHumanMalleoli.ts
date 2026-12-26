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
 */
export function readHumanMalleoli(points: readonly IAutoMovieVector3[], joint: IAutoMovieVector3): number {
  let least: number = Infinity;
  for (let degrees: number = 0; degrees < 180; ++degrees) {
    const turn: number = degrees * Math.PI / 180;
    const [c, s]: [number, number] = [AutoMovieGeometryMath.cos(turn), AutoMovieGeometryMath.sin(turn)];
    let [low, high]: [number, number] = [0, 0];
    for (const { x, z } of points) {
      const across: number = c * (x - joint.x) + s * (z - joint.z);
      const along: number = c * (z - joint.z) - s * (x - joint.x);
      if (Math.abs(along) > BESIDE * Math.abs(across)) continue;
      low = Math.min(low, across);
      high = Math.max(high, across);
    }
    least = Math.min(least, high - low);
  }
  return least;
}

/** ESTIMATE: half the width of an ankle bone from front to back, 14 mm, against its way from the middle of the joint, 36 mm. */
const BESIDE: number = 0.4;

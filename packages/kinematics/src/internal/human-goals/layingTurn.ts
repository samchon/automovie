import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Degrees about the normal of a palm that lay it with the fingers on from the
 * arm. A hand that closes round a limb keeps its fingers across the limb, and
 * only the way round follows the arm.
 *
 * @param laid The palm's world attitude at no turn, its fingers along the third axis.
 * @param way From the shoulder to the place of the palm.
 */
export function layingTurn(laid: IAutoMovieQuaternion, way: Vector, closes: boolean): number {
  const side: number = V.dot(way, Q.rotateVector(laid, { x: 1, y: 0, z: 0 }));
  const ahead: number = V.dot(way, Q.rotateVector(laid, { x: 0, y: 0, z: 1 }));
  if (closes) return ahead < 0 ? 180 : 0;
  return Math.atan2(side, ahead) / Q.DEG2RAD;
}

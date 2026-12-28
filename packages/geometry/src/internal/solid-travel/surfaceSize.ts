import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { ITraveller } from "./ITraveller";

/**
 * Metres from the origin of its body within which a solid lies. A ground has no end below, and is one
 * only while it stands upright. Then no direction in which it ends asks for more than its corners.
 */
export function surfaceSize(traveller: ITraveller, { body, reach }: ITraveller.ISolid, time: number): number {
  if (body.floor === null) return reach;
  const { x, z }: IAutoMovieQuaternion = traveller.stops[Math.max(0, traveller.passed(time))]!.rotation;
  if (x !== 0 || z !== 0 || traveller.angularSpeed(time) !== 0) return Infinity;
  return body.reach + Math.abs(body.centre[0]!) + Math.abs(body.centre[1]!) + Math.abs(body.centre[2]!);
}

import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { IDENTITY } from "../reference-frames/IDENTITY";

/**
 * The shortest angle of a rotation from rest, its quaternion normalized first.
 *
 * @param q The rotation, any length.
 * @returns The angle, degrees, from 0 through 180.
 */
export function degrees(q: IAutoMovieQuaternion): number {
  return (
    (AutoMovieEngineQuaternion.angleAfterNormalize(q, IDENTITY) * 180) /
    Math.PI
  );
}

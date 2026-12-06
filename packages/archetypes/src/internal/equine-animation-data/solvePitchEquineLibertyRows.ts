import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The pitch, degrees, that brings a point at an offset from its pivot to a
 * height above the pivot: nose-up when `up`, else nose-down.
 */
export function solvePitchEquineLibertyRows(
  offset: IAutoMovieVector3,
  forward: IAutoMovieVector3,
  height: number,
  up: boolean,
): number {
  const z: number = AutoMovieEngineVector3.dot(offset, forward);
  const y: number = offset.y;
  const length: number = Math.hypot(z, y);
  const alpha: number = Math.atan2(z, y);
  const spread: number = Math.acos(
    Math.max(-1, Math.min(1, height / length)),
  );
  return ((up ? alpha + spread : alpha - spread) * 180) / Math.PI;
}

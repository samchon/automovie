import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Unit labial direction in the crown section, also checked for an isolated tooth.
 * @param axis Direction from the neck toward the tip.
 * @param out Outward direction of the tooth.
 */
export function humanToothLabialAxis(
  axis: AutoMovieVector3Tuple,
  out: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const v: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(out, AutoMovieGeometrySolidVector.scale(axis, AutoMovieGeometrySolidVector.dot(out, axis))));
  if (v === null)
    throw new Error("tooth's labial direction lies along its axis");
  return v;
}

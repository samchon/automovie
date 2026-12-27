import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { Vector3 } from "three";

/** Angle in radians, retaining the right angle a drawing reports for a collapsed direction. */
export function humanInspectionAngle(a: Vector3, b: Vector3): number {
  const scale: number = Math.sqrt(a.lengthSq() * b.lengthSq());
  return scale === 0 ? Math.PI / 2 : AutoMovieGeometryMath.acos(Math.min(1, Math.max(-1, a.dot(b) / scale)));
}

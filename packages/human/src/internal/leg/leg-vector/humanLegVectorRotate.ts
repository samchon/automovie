import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";


/** A vector turned about a unit axis by an angle (Rodrigues' formula). */
export function humanLegVectorRotate(
  v: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  angle: number,
): AutoMovieVector3Tuple {
  if (angle === 0) return v;
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  const k: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(axis, v);
  const d: number = AutoMovieEngineSolidVector.dot(axis, v) * (1 - c);
  return [
    v[0] * c + k[0] * s + axis[0] * d,
    v[1] * c + k[1] * s + axis[1] * d,
    v[2] * c + k[2] * s + axis[2] * d,
  ];
}

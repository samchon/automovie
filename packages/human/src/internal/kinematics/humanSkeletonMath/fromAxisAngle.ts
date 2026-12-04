import type { AutoMovieQuaternionTuple, AutoMovieVector3Tuple } from "@automovie/interface";

export function fromAxisAngle(
  axis: AutoMovieVector3Tuple,
  degrees: number,
): AutoMovieQuaternionTuple {
  const h: number = (degrees * Math.PI) / 360;
  const s: number = Math.sin(h);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(h)];
}

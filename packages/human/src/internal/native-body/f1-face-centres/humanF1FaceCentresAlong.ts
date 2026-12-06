import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Point `o + t d` on a ray. */
export function humanF1FaceCentresAlong(o: AutoMovieVector3Tuple, d: AutoMovieVector3Tuple, t: number): AutoMovieVector3Tuple {
  return [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]];
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ISectionPlace } from "./ISectionPlace";

/** Point of a section's own coordinates in its place. */
export function placeSectionPoint(
  place: ISectionPlace,
  x: number,
  z: number,
): AutoMovieVector3Tuple {
  return [
    place.origin[0] + x * place.u[0] + z * place.v[0],
    place.origin[1] + x * place.u[1] + z * place.v[1],
    place.origin[2] + x * place.u[2] + z * place.v[2],
  ];
}

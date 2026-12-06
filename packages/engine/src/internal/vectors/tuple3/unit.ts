import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { norm } from "./norm";

export function unit(
  a: Readonly<AutoMovieVector3Tuple>,
): AutoMovieVector3Tuple | null {
  const l: number = norm(a);
  return l > 0 ? [a[0] / l, a[1] / l, a[2] / l] : null;
}

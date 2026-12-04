import type { IAutoMovieConicArc, IAutoMoviePolarSector } from "@automovie/interface";

import { locate } from "./locate";
import { outside } from "./outside";

export function radius(
  a: number,
  b: number,
  r: number,
  phi: number,
): IAutoMoviePolarSector.Jet {
  const ray: IAutoMovieConicArc.IRay | null = locate(a, b, r, phi);
  if (ray === null) throw outside(phi);
  return ray.radial;
}

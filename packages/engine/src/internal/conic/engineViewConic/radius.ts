import type { IAutoMoviePolarSector, IAutoMovieViewConic } from "@automovie/interface";

import { read } from "./read";
import { unread } from "./unread";

export function radius(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): IAutoMoviePolarSector.Jet {
  const ray: IAutoMovieViewConic.IRay | null = read(curve, phi);
  if (ray === null) throw unread(curve, phi);
  return ray.radial;
}

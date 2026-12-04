import type { IAutoMovieConicArc, IAutoMovieConicHermite, IAutoMoviePolarSector } from "@automovie/interface";

import { locate } from "./locate";
import { unread } from "./unread";

export function radius(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): IAutoMoviePolarSector.Jet {
  const ray: IAutoMovieConicArc.IRay | null = locate(patch, angle);
  if (ray === null) throw unread(patch, angle);
  return ray.radial;
}

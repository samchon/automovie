
import { locate } from "./locate";
import { unread } from "./unread";
import type { IAutoMovieConicArc } from "../../../geometry/curve/IAutoMovieConicArc";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import type { IAutoMoviePolarSector } from "../../../geometry/curve/IAutoMoviePolarSector";

/**
 * Read the polar jet on the end's closed angular interval.
 *
 * Throws where the angle has no admitted ray; `locate` is the nullable reading.
 */
export function radius(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): IAutoMoviePolarSector.Jet {
  const ray: IAutoMovieConicArc.IRay | null = locate(patch, angle);
  if (ray === null) throw new Error(unread(patch, angle));
  return ray.radial;
}

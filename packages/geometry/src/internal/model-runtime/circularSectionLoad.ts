import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { dot, subtract } from "../vectors/vector3";

/**
 * Transverse breaking force in newtons of a solid round cantilever.
 * The section modulus is πr³/4. Only the axial distance contributes to the arm.
 */
export function circularSectionLoad(
  rupture: number,
  radius: number,
  axis: IAutoMovieVector3,
  root: IAutoMovieVector3,
  site: IAutoMovieVector3,
): number {
  const arm = Math.abs(dot(axis, subtract(site, root)));
  if (arm === 0 || overflowsBinary64(arm))
    throw new RangeError("Invalid rupture stress or lever arm");
  const load = rupture * Math.PI * powBinary64(radius, 3) / (4 * arm);
  if (!(load > 0) || overflowsBinary64(load))
    throw new RangeError("Invalid rupture stress or lever arm");
  return load;
}

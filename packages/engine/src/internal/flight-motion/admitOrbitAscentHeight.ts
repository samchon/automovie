import type { IAutoMovieVector3 } from "@automovie/interface";

import { refuseKernel } from "../motion-validation/refuseKernel";
import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import type { IOrbitAscentRefusal } from "./IOrbitAscentRefusal";
import { refuseOrbitAscentPrecision } from "./refuseOrbitAscentPrecision";

/** Refuse an arithmetic overflow or another contact with the pad plane. */
export function admitOrbitAscentHeight(
  sample: IOrbitAscentFlight,
  lowest: number,
  time: number,
  pitch: number,
  pad: IAutoMovieVector3,
): IOrbitAscentRefusal | null {
  if ([sample.distance, sample.ahead, sample.up, lowest, pad.y + sample.height,
    Math.abs(pad.x) + sample.distance, Math.abs(pad.z) + sample.distance].some(
      (value: number): boolean => Math.abs(value) === Infinity,
    ))
    return refuseOrbitAscentPrecision("burnout", time);
  return lowest <= 0 || sample.height <= 0
    ? refuseKernel(
        "ground",
        "pitch",
        lowest,
        `keep the craft above the pad through ${time} s by pitching later or below ${pitch} degrees`,
        {
          minimum: 0,
          unit: "m",
        },
      )
    : null;
}

import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type { Located } from "./Located";
import { locateReading } from "./locateReading";
import { unread } from "./unread";
import { hypotBinary64 } from "../../binary64/binary64Operations";

/** Read the radius of the admitted projective point. */
export function value(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const selected: Located | null = locateReading(patch, angle);
  if (selected === null)
    return refuseGeometry("surface", unread(patch, angle), { path: "$input.angle", value: angle });
  const value: number =
    selected.position === "first"
      ? patch.extent
      : hypotBinary64(...selected.reading.point);
  if (!(value > 0))
    return refuseGeometry("surface", `G2 conic end has no positive radius at angle ${angle}`, {
      path: "$input.angle",
      value: angle,
    });
  return { success: true, value };
}

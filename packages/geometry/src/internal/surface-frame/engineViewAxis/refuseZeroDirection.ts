import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/** Refuse an authored direction whose length is zero or overflows, or return null. */
export function refuseZeroDirection(
  name: string,
  direction: AutoMovieVector3Tuple,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null {
  const norm: number = hypotBinary64(direction[0], direction[1], direction[2]);
  return norm === Infinity || norm <= 0
    ? refuseGeometry("surface", `${name} is not a nonzero direction`, {
        path: `$input.${name}`,
        value: direction,
      })
    : null;
}

import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import type { Direction } from "./Direction";
import { hypotBinary64 } from "../../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Read the admitted direction of an arc point. */
export function towards(
  point: readonly [number, number],
): IAutoMovieResult<Direction, IAutoMovieGeometryError, null> {
  const size: number = hypotBinary64(point[0], point[1]);
  if (size <= 0)
    return refuseGeometry(
      "surface",
      "The native primal point has no positive norm.",
      { path: "$input.point", value: point },
    );
  const radial: [number, number] = [point[0] / size, point[1] / size];
  return {
    success: true,
    value: { p: [point[0], point[1]], radial, turn: [-radial[1], radial[0]] },
  };
}

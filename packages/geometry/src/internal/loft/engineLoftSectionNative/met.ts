import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";
import * as AutoMovieGeometryResultOperations from "../../../operations/AutoMovieGeometryResultOperations";
import type { Reader } from "./Reader";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** Read the chain's ray and radial derivatives at a phase. */
export function met(
  read: Reader,
  phi: number,
): IAutoMovieResult<IAutoMovieViewChain.IReading, IAutoMovieGeometryError, null> {
  const at: IAutoMovieViewChain.IReading | null = read(phi);
  return at === null
    ? refuseGeometry(
        "surface",
        "The split-quarter chain has no admitted phase reading.",
        { path: "$input.phase", value: phi },
      )
    : { success: true, value: at };
}

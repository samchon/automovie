import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartPort,
} from "@automovie/interface";

import type { PartTurn } from "./mechanism/PartTurn";
import { PART_FRAMES } from "./PART_FRAMES";

/**
 * Construct a plain part port declaration from coordinates, orientation and acceptance mode.
 */
export function partPort(
  xyz: readonly [
    IAutoMovieModelDeclaration.IBind<number, string>,
    IAutoMovieModelDeclaration.IBind<number, string>,
    IAutoMovieModelDeclaration.IBind<number, string>,
  ],
  accepts: IAutoMoviePartPort["accepts"] = "both",
  xyzw: PartTurn = PART_FRAMES.IDENTITY,
  fit?: IAutoMoviePartPort["fit"],
): IAutoMoviePartPort {
  return fit !== undefined
    ? { frame: { xyz, xyzw }, accepts, fit }
    : { frame: { xyz, xyzw }, accepts };
}

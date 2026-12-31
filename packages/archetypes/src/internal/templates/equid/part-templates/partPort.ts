import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartPort,
} from "@automovie/interface";

import type { PartTurn } from "./mechanism/PartTurn";
import { placedPort } from "./placedPort";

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
  turn?: PartTurn,
  fit?: IAutoMoviePartPort["fit"],
): IAutoMoviePartPort {
  return placedPort({ at: xyz, turn, accepts, fit });
}

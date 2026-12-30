import type { IAutoMoviePartPort } from "@automovie/interface";

import { placedPort as bodyPort } from "../part-templates/placedPort";
import type { IObjectPart } from "./IObjectPart";

/** The port at a stated place, which takes a part from either side. */
export function placedPort(placed: IObjectPart.IPlaced): IAutoMoviePartPort {
  return bodyPort({
    at: placed.at,
    turn: placed.facing ?? (placed.turns ? { turns: placed.turns } : placed.turn),
    accepts: "both",
  });
}

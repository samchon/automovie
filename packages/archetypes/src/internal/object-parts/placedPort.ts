import type { IAutoMoviePartPort } from "@automovie/interface";

import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";

/** The port at a stated place, which takes a part from either side. */
export function placedPort(placed: IObjectPart.IPlaced): IAutoMoviePartPort {
  return {
    frame: { xyz: placed.at ?? [0, 0, 0], xyzw: placed.turn ?? OBJECT_TURNS.IDENTITY },
    accepts: "both",
  };
}

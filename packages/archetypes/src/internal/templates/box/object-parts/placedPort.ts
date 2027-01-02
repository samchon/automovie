import type { IAutoMoviePartPort } from "@automovie/interface";

import type { IObjectPart } from "./IObjectPart";
import { placedFrame } from "./placedFrame";

/** The port at a stated place, which takes a part from either side. */
export function placedPort(placed: IObjectPart.IPlaced): IAutoMoviePartPort {
  return { frame: placedFrame(placed), accepts: "both" };
}

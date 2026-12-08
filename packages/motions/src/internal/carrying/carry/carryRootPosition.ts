import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICarryHold } from "./ICarryHold";

/**
 * A hold's place in the body's root frame.
 */
export function carryRootPosition(hold: ICarryHold): IAutoMovieVector3 {
  return hold.target.type === "offset"
    ? hold.target.transform.position
    : { x: 0, y: 0, z: 0 };
}

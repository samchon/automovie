import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IMatPose } from "./IMatPose";
import { FLAT } from "./FLAT";
import { STRAIGHT } from "./STRAIGHT";

/**
 * The straight-arm side plank on the `side` hand: the body in one line, the
 * bearing arm plumb under its shoulder, the other hand free.
 */
export function sidePlank(side: AutoMovieHumanSide): IMatPose {
  return {
    shape: [STRAIGHT, { type: "plumb", side }],
    prefer: { joints: FLAT },
  };
}

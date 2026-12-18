import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IMatPose } from "./IMatPose";
import { FLAT } from "./FLAT";
import { PLUMB } from "./PLUMB";

/** The mountain climber's key: one knee driven toward the chest in the plank. */
export function climber(knee: AutoMovieHumanSide): IMatPose {
  const other: AutoMovieHumanSide = knee === "left" ? "right" : "left";
  return {
    shape: [{ type: "straight", side: other }, ...PLUMB],
    prefer: {
      joints: {
        ...FLAT,
        [`${knee}UpperLeg`]: [100, 0, 0],
        [`${knee}LowerLeg`]: [110, 0, 0],
      },
    },
  };
}

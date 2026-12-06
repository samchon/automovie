import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { IDENTITY } from "../../reference-frames/IDENTITY";
import type { ICarryHold } from "./ICarryHold";
import { carryRootPosition } from "./carryRootPosition";

/**
 * The point midway between two handholds in the body's root frame: where a
 * handle bar held in both hands takes the cart's resistance.
 */
export function carryBetween(
  holds: readonly ICarryHold[],
): IAutoMovieMotionFrameTarget {
  return {
    type: "offset",
    of: { type: "root" },
    transform: {
      position: AutoMovieEngineVector3.prepareLerp(
        carryRootPosition(holds[0]!),
        carryRootPosition(holds[1]!),
      )(0.5),
      rotation: IDENTITY,
    },
  };
}

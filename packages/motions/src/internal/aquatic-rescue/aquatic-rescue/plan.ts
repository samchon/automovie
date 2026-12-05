import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITow } from "./ITow";
import { SHORT as AQUATIC_RESCUE_BOUNDS_SHORT } from "../aquatic-rescue-bounds/SHORT";
import { GRIP as AQUATIC_RESCUE_BOUNDS_GRIP } from "../aquatic-rescue-bounds/GRIP";
import { TOW as AQUATIC_RESCUE_BOUNDS_TOW } from "../aquatic-rescue-bounds/TOW";

/**
 * The tow from the victim's position to `SHORT` before the edge.
 */
export function plan(from: IAutoMovieVector3, edge: IAutoMovieVector3): ITow {
  const flat: IAutoMovieVector3 = {
    x: edge.x - from.x,
    y: 0,
    z: edge.z - from.z,
  };
  const distance: number = AutoMovieEngineVector3.length(flat);
  const length: number = Math.max(0, distance - AQUATIC_RESCUE_BOUNDS_SHORT);
  return {
    from,
    toward:
      distance > 0
        ? AutoMovieEngineVector3.scale(flat, 1 / distance)
        : { x: 0, y: 0, z: 1 },
    length,
    end: Math.max(AQUATIC_RESCUE_BOUNDS_GRIP, length / AQUATIC_RESCUE_BOUNDS_TOW),
  };
}

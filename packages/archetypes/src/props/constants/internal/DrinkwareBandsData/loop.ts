import { AutoMovieEngineHandAnthropometry } from "@automovie/engine";
import type { IAutoMovieHandAnthropometry } from "@automovie/interface";
import { AutoMovieArchetypeUnits } from "../../../../core/AutoMovieArchetypeUnits";

import type { ILoopResult } from "./ILoopResult";
import { depth } from "./depth";

/**
 * A hand's loop, metres: the index's and the middle finger's breadths at their
 * second joint from the tip side by side, and the thicker one's depth; women's
 * means, then men's.
 */
export function loop(k: 0 | 1): ILoopResult {
  const index: IAutoMovieHandAnthropometry.IJoint =
    AutoMovieEngineHandAnthropometry.JOINTS[k][1]![1];
  const middle: IAutoMovieHandAnthropometry.IJoint =
    AutoMovieEngineHandAnthropometry.JOINTS[k][2]![1];
  return {
    tall:
      (index.breadth + middle.breadth) * AutoMovieArchetypeUnits.MILLIMETRE,
    deep:
      Math.max(depth(index), depth(middle)) *
      AutoMovieArchetypeUnits.MILLIMETRE,
  };
}

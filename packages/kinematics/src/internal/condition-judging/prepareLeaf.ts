import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IPredicateLeaf } from "../motion-measuring/IPredicateLeaf";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import { activeTimes } from "./activeTimes";
import { afterTimes } from "./afterTimes";
import { judgeTimes } from "./judgeTimes";
import { judgeWithin } from "./judgeWithin";
import { takenTimes } from "./takenTimes";

/** Prepare one leaf of a predicate, of whichever kind. */
export function prepareLeaf(
  context: IMeasureContext,
  readers: readonly IMeasureReader[],
  leaf: IPredicateLeaf,
  interval: IAutoMovieMotionInterval,
  side: AutoMovieCompilerSide,
): IJudgedLeaf {
  switch (leaf.type) {
    case "within":
      return judgeWithin(context, readers, leaf, interval, side);
    case "active":
      return judgeTimes(activeTimes(context, leaf.statement), leaf.holds, side);
    case "after":
      return judgeTimes(afterTimes(context, leaf.moment), leaf.holds, side);
    case "taken":
      return judgeTimes(
        takenTimes(context.motion, leaf.frame),
        leaf.holds,
        side,
      );
  }
}

import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingPredicate,
} from "@automovie/interface";

import type { IMeasurePredicate } from "./IMeasurePredicate";
import type { IMeasureReader } from "./IMeasureReader";
import type { StatementWalk } from "./StatementWalk";
import { walkBounds } from "./walkBounds";
import { walkMeasure } from "./walkMeasure";

/**
 * Take a predicate of a statement and write its measures to the end of `readers`.
 *
 * @param holds False under an odd number of negations. All parts false is then any part
 * false, and the reverse.
 */
export function walkPredicate(
  walk: StatementWalk,
  seconds: Float64Array,
  predicate: AutoMovieResolvedNumbers<IAutoMovieStagingPredicate>,
  readers: IMeasureReader[],
  holds: boolean = true,
): IMeasurePredicate {
  switch (predicate.type) {
    case "within": {
      const measure: number = readers.length;
      walkMeasure(walk, predicate.measure, readers);
      const bounds = walkBounds(walk, seconds, predicate.within);
      return {
        type: "within",
        measure,
        bounds,
        stated: predicate.within,
        tolerance: predicate.tolerance ?? null,
        holds,
      };
    }
    case "active":
      return { type: "active", statement: walk.named(), holds };
    case "after":
      return { type: "after", moment: walk.moment(), holds };
    case "taken":
      return { type: "taken", frame: walk.frame(), holds };
    case "not":
      return walkPredicate(walk, seconds, predicate.of, readers, !holds);
    case "all":
    case "any":
      return {
        type: (predicate.type === "all") === holds ? "all" : "any",
        of: predicate.of.map((part) =>
          walkPredicate(walk, seconds, part, readers, holds),
        ),
      };
  }
}

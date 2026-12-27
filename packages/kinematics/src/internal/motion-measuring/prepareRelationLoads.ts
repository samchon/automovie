import type {
  AutoMovieCompilerSide,
} from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import { createContext } from "./createContext";
import { loadStatement } from "./loadStatement";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareLoads } from "./prepareLoads";
import { standingLoads } from "./standingLoads";

/**
 * Prepare a reusable relation-load reader for one compiled motion.
 *
 * Builds the measurement context, bearing preparation, and a collision-free occurrence index
 * keyed by both `address.path` and `address.passes` (matching `sameAddress`) once so reading
 * loads at multiple instants only evaluates timestamp-dependent bearing queries.
 */
export function prepareRelationLoads(
  props: AutoMovieKinematicsLoadReading.IPrepareProps,
  demand: "reader" | "instant" = "reader",
): AutoMovieKinematicsLoadReading.IReader {
  const { motion } = props;
  const context = createContext(props, null);
  const measure = prepareBearingMeasure(context);
  const occurrences = motion.relations.map(({ statement }) => {
    const index = loadStatement(context, statement);
    return typeof index === "number" ? index : { type: "unknown" as const, missing: index };
  });

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly (AutoMovieKinematicsLoadReading.Load | null)[] => {
    const loadOf = prepareLoads(context, second, side, measure);
    return motion.relations.map(({ interval }, r) => {
      if (!holdsAt(interval, second, side)) return null;
      const index = occurrences[r]!;
      if (typeof index !== "number") return index;
      const load = loadOf(index);
      if (load === null) return null;
      return "type" in load
        ? { type: "unknown", missing: load.missing }
        : { type: "loaded", ...load };
    });
  };
  return demand === "reader" ? (standingLoads(context, read) ?? { read }) : { read };
}

import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import { createContext } from "./createContext";
import { nameStatement } from "./nameStatement";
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
  const { staging, motion } = props;
  const context = createContext(props, null);
  const measure = prepareBearingMeasure(context);
  // Collision-free occurrence index matching `sameAddress` (first occurrence wins).
  const byAddress: Map<string, number> = new Map();
  for (let index: number = 0; index < staging.statements.length; ++index) {
    const key: string = addressKey(staging.statements[index]!.address);
    if (!byAddress.has(key)) byAddress.set(key, index);
  }
  const occurrences = motion.relations.map(({ statement }) => {
    const index: number = byAddress.get(addressKey(statement)) ?? -1;
    const resolved = staging.statements[index];
    return resolved?.statement.type === "relation" && resolved.frames.length >= 2
      ? index
      : {
          type: "unknown" as const,
          missing: `staging relation ${nameStatement(statement)}`,
        };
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
  return demand === "reader"
    ? (standingLoads(context, read) ?? { read })
    : { read };
}

/** Length-prefixed encoding of `address.path` and `address.passes`, collision-free for any strings. */
function addressKey({ path, passes }: IAutoMovieStagingAddress): string {
  let key: string = `${path.length}:`;
  for (let i: number = 0; i < path.length; ++i) {
    const segment: string = path[i]!;
    key += `${segment.length}:${segment}`;
  }
  key += `|${passes.length}:`;
  for (let i: number = 0; i < passes.length; ++i) key += `${passes[i]!},`;
  return key;
}

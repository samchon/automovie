import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import { createContext } from "./createContext";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareLoads } from "./prepareLoads";

/**
 * Prepare a reusable relation-load reader for one compiled motion.
 *
 * Builds the measurement context, bearing preparation, and a collision-free occurrence index
 * keyed by both `address.path` and `address.passes` (matching `sameAddress`) once so reading
 * loads at multiple instants only evaluates timestamp-dependent bearing queries.
 */
export function prepareRelationLoads(
  props: AutoMovieKinematicsLoadReading.IPrepareProps,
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
  const relationIndices: Int32Array = new Int32Array(motion.relations.length);
  for (let r: number = 0; r < motion.relations.length; ++r)
    relationIndices[r] = byAddress.get(addressKey(motion.relations[r]!.statement)) ?? -1;

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly (AutoMovieKinematicsLoadReading.Load | null)[] => {
    const loadOf = prepareLoads(context, second, side, measure);
    return motion.relations.map(({ interval }, r) => {
      if (!holdsAt(interval, second, side)) return null;
      const index: number = relationIndices[r]!;
      if (index < 0) return null;
      const load = loadOf(index);
      if (load === null) return null;
      return "type" in load
        ? { type: "unknown", missing: load.missing }
        : { type: "loaded", ...load };
    });
  };
  return { read };
}

/** Length-prefixed encoding of `address.path` and `address.passes`, collision-free for any strings. */
function addressKey({ path, passes }: IAutoMovieStagingAddress): string {
  let key: string = `${path.length}:`;
  for (let i: number = 0; i < path.length; ++i) {
    const segment: string = path[i]!;
    key += `${segment.length}:${segment}`;
  }
  key += `|${passes.length}:`;
  for (let i: number = 0; i < passes.length; ++i)
    key += `${passes[i]!},`;
  return key;
}

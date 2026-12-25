import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import { createContext } from "./createContext";
import { prepareLoads } from "./prepareLoads";

/** Read the load of each relation of a motion at one second, in their order. */
export function readRelationLoads(
  props: AutoMovieKinematicsLoadReading.IProps,
): readonly (AutoMovieKinematicsLoadReading.Load | null)[] {
  const { staging, motion, second, side } = props;
  const loadOf = prepareLoads(createContext(props, null), second, side);
  // Pre-index statement addresses once so each relation lookup is O(1).
  const byAddress: Map<string, number> = new Map();
  for (let index: number = 0; index < staging.statements.length; ++index)
    byAddress.set(staging.statements[index]!.address.path.join("\0"), index);
  return motion.relations.map(({ interval, statement }) => {
    if (!holdsAt(interval, second, side)) return null;
    const index: number = byAddress.get(statement.path.join("\0")) ?? -1;
    if (index < 0) return null;
    const load = loadOf(index);
    if (load === null) return null;
    return "type" in load
      ? { type: "unknown", missing: load.missing }
      : { type: "loaded", ...load };
  });
}

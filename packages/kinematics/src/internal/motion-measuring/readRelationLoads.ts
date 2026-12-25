import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import { createContext } from "./createContext";
import { prepareLoads } from "./prepareLoads";
import { sameAddress } from "./sameAddress";

/** Read the load of each relation of a motion at one second, in their order. */
export function readRelationLoads(
  props: AutoMovieKinematicsLoadReading.IProps,
): readonly (AutoMovieKinematicsLoadReading.Load | null)[] {
  const { staging, motion, second, side } = props;
  const loadOf = prepareLoads(createContext(props, null), second, side);
  return motion.relations.map(({ interval, statement }) => {
    if (!holdsAt(interval, second, side)) return null;
    const load = loadOf(
      staging.statements.findIndex(({ address }) =>
        sameAddress(address, statement),
      ),
    );
    if (load === null) return null;
    return "type" in load
      ? { type: "unknown", missing: load.missing }
      : { type: "loaded", ...load };
  });
}

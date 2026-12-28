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
 * Before the first active relation, the intervals alone determine the answer.
 * The first active query prepares the occurrence index. Only a known relation
 * needs a bearing calculation.
 */
export function prepareRelationLoads(
  props: AutoMovieKinematicsLoadReading.IPrepareProps,
  demand: "reader" | "instant" = "reader",
): AutoMovieKinematicsLoadReading.IReader {
  const { motion } = props;
  if (!motion.relations.length) return { read: () => [] };
  let ready: AutoMovieKinematicsLoadReading.IReader | undefined;
  return {
    read(second, side) {
      if (!ready) {
        if (!motion.relations.some(({ interval }) => holdsAt(interval, second, side)))
          return motion.relations.map(() => null);
        ready = activeReader(props, demand);
      }
      return ready.read(second, side);
    },
  };
}

function activeReader(
  props: AutoMovieKinematicsLoadReading.IPrepareProps,
  demand: "reader" | "instant",
): AutoMovieKinematicsLoadReading.IReader {
  const { motion } = props;
  const context = createContext(props, null);
  let measure: ReturnType<typeof prepareBearingMeasure> | undefined;
  const occurrences: (
    | number
    | { readonly type: "unknown"; readonly missing: string }
    | undefined
  )[] = new Array(motion.relations.length);

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly (AutoMovieKinematicsLoadReading.Load | null)[] => {
    let loadOf: ReturnType<typeof prepareLoads> | undefined;
    return motion.relations.map(({ interval }, r) => {
      if (!holdsAt(interval, second, side)) return null;
      let index = occurrences[r];
      if (index === undefined) {
        const resolved = loadStatement(context, motion.relations[r]!.statement);
        index = typeof resolved === "number"
          ? resolved
          : { type: "unknown" as const, missing: resolved };
        occurrences[r] = index;
      }
      if (typeof index !== "number") return index;
      measure ??= prepareBearingMeasure(context);
      loadOf ??= prepareLoads(context, second, side, measure);
      const load = loadOf(index);
      if (load === null) return null;
      return "type" in load
        ? { type: "unknown", missing: load.missing }
        : { type: "loaded", ...load };
    });
  };
  return demand === "reader" ? (standingLoads(context, read) ?? { read }) : { read };
}

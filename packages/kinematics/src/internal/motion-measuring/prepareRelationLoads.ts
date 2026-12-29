import type {
  AutoMovieCompilerSide,
} from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import type { ILoadSearch } from "./ILoadSearch";
import { createContext } from "./createContext";
import { findLoadOver } from "./findLoadOver";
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
  const search: ILoadSearch = {};
  let ready: Pick<AutoMovieKinematicsLoadReading.IReader, "read"> | undefined;
  return {
    over: ({ relation, interval, most }) => findLoadOver({ ...props, relation, interval, most }, search),
    read(second, side) {
      if (!ready) {
        if (!motion.relations.some(({ interval }) => holdsAt(interval, second, side)))
          return motion.relations.map(() => null);
        ready = activeReader(props, demand, search);
      }
      return ready.read(second, side);
    },
  };
}

function activeReader(
  props: AutoMovieKinematicsLoadReading.IPrepareProps,
  demand: "reader" | "instant",
  search: ILoadSearch,
): Pick<AutoMovieKinematicsLoadReading.IReader, "read"> {
  const { motion } = props;
  search.context ??= createContext(props, null);
  const context = search.context;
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
      search.measure ??= prepareBearingMeasure(context);
      const measure = search.measure;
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

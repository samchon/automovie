import type {
  AutoMovieCompilerSide,
  IAutoMovieStagingAddress,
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
  demand: "reader" | "instant" | "occurrences" = "reader",
): AutoMovieKinematicsLoadReading.IReader {
  const { motion } = props;
  if (demand === "occurrences") return indexedReader(props);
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

/** Retain just the address index. A measurement and its bearing tables live for one read. */
function indexedReader(props: AutoMovieKinematicsLoadReading.IPrepareProps): AutoMovieKinematicsLoadReading.IReader {
  const { motion, staging } = props;
  const count = staging.statements.length;
  const index = new Int32Array(count + motion.relations.length);
  const order = index.subarray(0, count);
  const slots = index.subarray(count);
  let sorted = false;
  const statementAt = (address: IAutoMovieStagingAddress): number => {
    const { statements } = staging;
    if (!sorted) {
      for (let i = 0; i < count; ++i) order[i] = i;
      // Stable order keeps the first statement when an address occurs twice.
      order.sort((a, b) => compare(statements[a]!.address, statements[b]!.address));
      sorted = true;
    }
    let low = 0;
    let high = count;
    while (low < high) {
      const mid = low + Math.floor((high - low) / 2);
      if (compare(statements[order[mid]!]!.address, address) < 0) low = mid + 1;
      else high = mid;
    }
    return low < count && compare(statements[order[low]!]!.address, address) === 0 ? order[low]! : -1;
  };
  // Bearing measurements read a held placement through its relation too.
  // A carrier may be visited before its own turn in the load array.
  const holderAt = (relation: number): number => {
    if (slots[relation] !== 0) return slots[relation]! - 1;
    const number = statementAt(motion.relations[relation]!.statement);
    const resolved = staging.statements[number];
    if (resolved?.statement.type === "relation" && resolved.frames.length >= 2)
      slots[relation] = number + 1;
    return number;
  };
  return {
    index,
    over: (query) => findLoadOver({ ...props, ...query }),
    read(second, side) {
      if (!motion.relations.some(({ interval }) => holdsAt(interval, second, side)))
        return motion.relations.map(() => null);
      const context = createContext(props, null, undefined, statementAt, holderAt);
      return activeReader(props, "instant", { context }, slots).read(second, side);
    },
  };
}

/** Compare whole paths and passes without allocating serialized keys. */
function compare(a: IAutoMovieStagingAddress | null, b: IAutoMovieStagingAddress | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  if (a.path.length !== b.path.length) return a.path.length - b.path.length;
  for (let i = 0; i < a.path.length; ++i)
    if (a.path[i] !== b.path[i]) return a.path[i]! < b.path[i]! ? -1 : 1;
  if (a.passes.length !== b.passes.length) return a.passes.length - b.passes.length;
  for (let i = 0; i < a.passes.length; ++i)
    if (a.passes[i] !== b.passes[i]) return a.passes[i]! - b.passes[i]!;
  return 0;
}

function activeReader(
  props: AutoMovieKinematicsLoadReading.IPrepareProps,
  demand: "reader" | "instant",
  search: ILoadSearch,
  slots?: Int32Array,
): Pick<AutoMovieKinematicsLoadReading.IReader, "read"> {
  const { motion } = props;
  search.context ??= createContext(props, null);
  const context = search.context;
  const occurrences: (
    | number
    | { readonly type: "unknown"; readonly missing: string }
    | undefined
  )[] = slots ? [] : new Array(motion.relations.length);

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): readonly (AutoMovieKinematicsLoadReading.Load | null)[] => {
    let loadOf: ReturnType<typeof prepareLoads> | undefined;
    return motion.relations.map(({ interval }, r) => {
      if (!holdsAt(interval, second, side)) return null;
      let index = slots && slots[r] !== 0 ? slots[r]! - 1 : occurrences[r];
      if (index === undefined) {
        const resolved = loadStatement(context, motion.relations[r]!.statement);
        index = typeof resolved === "number"
          ? resolved
          : { type: "unknown" as const, missing: resolved };
        if (!slots) occurrences[r] = index;
        else if (typeof index === "number") slots[r] = index + 1;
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

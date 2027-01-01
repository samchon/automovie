import { AutoMovieGeometrySortedSearchOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { frameParts } from "../motion-measuring/frameParts";
import type { IStatementTime } from "./IStatementTime";
import { keptSeconds } from "./keptSeconds";

interface IAssumptionReads {
  hasBase(body: number, at: number): boolean;
  hasComfort(body: number): boolean;
  bearingEnds(body: number): readonly number[];
  statesRoot(body: number, at: number): boolean;
  statesSite(body: number, site: number, at: number): boolean;
}

interface IBearings {
  readonly roots: Map<number, number[]>;
  readonly sites: Map<number, Map<number, number[]>>;
}

/** Membership questions about one report. Only the callers that need statement identities enumerate active rows. */
export function prepareAssumptionReads(
  inStartOrder: () => readonly IStatementTime[],
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
): IAssumptionReads {
  let bases: Map<number, number[]> | undefined;
  let bearings: IBearings | undefined;
  const comforts: boolean[] = [];
  const ends: number[][] = [];
  return {
    hasBase(body: number, at: number): boolean {
      if (!bases) {
        bases = new Map();
        for (const { resolved, interval } of inStartOrder())
          if (resolved.statement.type === "base")
            include(bases, resolved.bodies[0]!, interval.start, interval.end);
      }
      return contains(bases.get(body), at);
    },
    hasComfort(body: number): boolean {
      const { rig } = staging.bodies[body]!;
      // The unnamed comfort query needs just one joint with a comfort law.
      comforts[body] ??= rig.coordinates.some((_, coordinate) =>
        Boolean(coordinateFreedomOf(rig, coordinate)?.comfort),
      );
      return comforts[body]!;
    },
    bearingEnds(body: number): readonly number[] {
      ends[body] ??= [...new Set(staging.bodies[body]!.rig.carriers.flatMap(
        (carrier) => [...carrier.ends],
      ))].sort((a, b) => a - b);
      return ends[body]!;
    },
    statesRoot(body: number, at: number): boolean {
      return contains((bearings ??= indexBearings()).roots.get(body), at);
    },
    statesSite(body: number, site: number, at: number): boolean {
      return contains((bearings ??= indexBearings()).sites.get(body)?.get(site), at);
    },
  };

  function indexBearings(): IBearings {
    const roots: IBearings["roots"] = new Map();
    const sites: IBearings["sites"] = new Map();
    for (const { resolved, interval: { start, end } } of inStartOrder()) {
      const { statement } = resolved;
      if (statement.type === "base") {
        if (statement.root !== undefined) include(roots, resolved.bodies[0]!, start, end);
        continue;
      }
      if (statement.type !== "relation" && statement.type !== "goal" && statement.type !== "path")
        continue;
      // An explicit kept moment disqualifies only later seconds. A rested
      // direction refers to the query itself and therefore never cuts the span.
      let until: number = end;
      if (statement.type === "relation")
        for (const kept of keptSeconds(resolved, seconds, end))
          if (kept < until) until = kept;
      for (const frame of resolved.frames)
        for (const part of frameParts(frame)) {
          if (part.type === "derived") continue;
          if (part.type === "fixed" && part.link === 0) include(roots, part.body, start, end);
          if (statement.type !== "relation" || until < start) continue;
          let named: Map<number, number[]> | undefined = sites.get(part.body);
          if (!named) {
            named = new Map();
            sites.set(part.body, named);
          }
          include(named, part.site, start, until);
        }
    }
    return { roots, sites };
  }
}

/** Append closed spans in start order, merging overlaps and shared endpoints. */
function include(index: Map<number, number[]>, key: number, start: number, end: number): void {
  const edges: number[] | undefined = index.get(key);
  if (!edges) index.set(key, [start, end]);
  else if (start > edges[edges.length - 1]!) edges.push(start, end);
  else if (end > edges[edges.length - 1]!) edges[edges.length - 1] = end;
}

function contains(edges: readonly number[] | undefined, at: number): boolean {
  if (!edges) return false;
  const next: number = AutoMovieGeometrySortedSearchOperations.searchSorted(edges, at, "left");
  // Inside a span the next edge is its end. A single instant has two equal edges.
  return next % 2 === 1 || edges[next] === at;
}

import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingCycle } from "./IReadingCycle";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingExclusion } from "./IReadingExclusion";
import type { IReadingScope } from "./IReadingScope";
import { findEntry } from "./findEntry";
import { mapStatement } from "./mapStatement";

/**
 * Write out the exclusions of a relation that come in every pass of a cycle, once for each pass.
 *
 * Those listed next to each other with the same cycle take turns, pass by pass, so the result
 * is in the order in which the same exclusions would be listed one by one. All cycles that the
 * names can lead to have to be listed already.
 *
 * @param report Takes the finding of a name that leads to no cycle. Its exclusions are left out.
 * @param first Whether the first pass alone is written, so that each result stands for a
 *   declared exclusion.
 */
export function unrollExclusions(
  reading: IReading,
  entry: IReadingEntry,
  except: readonly IAutoMovieStagingRelation.IExclusion[],
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  first?: boolean,
): readonly IReadingExclusion[] {
  const quiet: IReading = { ...reading, report: AutoMovieGeometryRigReadingOperations.openReport() };
  // Whether a declared reference names a statement of the cycle is the same in every pass.
  const members: Map<IAutoMovieInstantReference, boolean> = new Map();
  const unrolled: IReadingExclusion[] = [];
  let next: number = 0;
  while (next < except.length) {
    const from: number = next++;
    const { every } = except[from]!;
    if (every === undefined) {
      unrolled.push({ origin: from, value: except[from]! });
      continue;
    }
    while (next < except.length && except[next]!.every === every) ++next;
    const cycle: IReadingCycle | null = findCycle(every, from);
    if (cycle === null) continue;
    const passes: number = first ? Math.min(1, cycle.passes.length) : cycle.passes.length;
    for (let pass: number = 0; pass < passes; ++pass)
      for (let origin: number = from; origin < next; ++origin)
        unrolled.push({ origin, value: atPass(except[origin]!, every, cycle, pass) });
  }
  return unrolled;

  function findCycle(every: string, index: number): IReadingCycle | null {
    const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = [...entry.segments, "except", index, "every"];
    const found = findEntry({ ...reading, report }, segments, entry.scope, every);
    if (found === null) return null;
    if (found.entry.node.type !== "cycle") {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "reference",
        segments,
        value: every,
        expected: "The id of a cycle",
        reason: `"${every}" is a ${found.entry.node.type}, which has no passes.`,
        fix: "Name a cycle, or state the exclusion once.",
        remedy: { at: segments.slice(0, -1) },
      });
      return null;
    }
    // A cycle that could not be opened has its own finding.
    return found.entry.cycle;
  }

  /** The exclusion as it is named in one pass. */
  function atPass(
    { every: _every, ...exclusion }: IAutoMovieStagingRelation.IExclusion,
    every: string,
    cycle: IReadingCycle,
    pass: number,
  ): IAutoMovieStagingRelation.IExclusion {
    return mapStatement(
      { type: "relation" as const, except: [exclusion] },
      [],
      ({ field, value }): unknown => field.type === "moment"
        ? move(value as IAutoMovieInstantReference, every, cycle, pass)
        : value,
    ).except[0]!;
  }

  function move(
    reference: IAutoMovieInstantReference,
    every: string,
    cycle: IReadingCycle,
    pass: number,
  ): IAutoMovieInstantReference {
    if (reference.type === "between") {
      const from: IAutoMovieInstantReference = move(reference.from, every, cycle, pass);
      const to: IAutoMovieInstantReference = move(reference.to, every, cycle, pass);
      return from === reference.from && to === reference.to
        ? reference
        : { ...reference, from, to };
    }
    if (reference.pass !== undefined) return reference;
    let member: boolean | undefined = members.get(reference);
    if (member === undefined) {
      member = isMember(reference.type === "instant" ? reference.id : reference.statement, cycle);
      members.set(reference, member);
    }
    if (member === false) return reference;
    const { later = 0, ...named } = reference;
    const index: number = pass + later;
    return index >= 0 && index < cycle.passes.length
      ? { ...named, pass: index }
      : {
          type: "edge",
          statement: every,
          side: index < 0 ? "begin" : "end",
          ...(reference.offset === undefined ? {} : { offset: reference.offset }),
        };
  }

  /** Whether a name leads to a statement of the passes. What is found without a pass means the same in every pass. */
  function isMember(name: string, cycle: IReadingCycle): boolean {
    if (findEntry(quiet, [], entry.scope, name) !== null) return false;
    const found = findEntry(quiet, [], entry.scope, name, { pass: 0 });
    return found !== null && isWithin(found.entry.scope, cycle);
  }
}

/** Whether a scope is a pass of a cycle or lies in one. */
function isWithin(scope: IReadingScope, cycle: IReadingCycle): boolean {
  for (let at: IReadingScope | null = scope; at !== null; at = at.parent)
    if (at.holder === cycle.entry) return true;
  return false;
}

import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

import type { IPassChoice } from "./IPassChoice";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";

/**
 * Find what an id means in a scope: in the scope itself first and then outward. A slash
 * leads into a group, and each leading `../` leaves one group, one pass of a cycle or one
 * group of a choice before the search begins.
 *
 * @param segments The place of the name. The pass is stated beside it.
 * @returns The occurrence, `begin` or `end` for a pass before the first or after the last one
 *   of its cycle together with that cycle, or `null` with the fault in the report.
 */
export function findEntry(
  { report }: IReading,
  segments: Reading.ReadingPath,
  scope: IReadingScope,
  name: string,
  { pass, later }: IPassChoice = {},
): { readonly entry: IReadingEntry; readonly beyond: "begin" | "end" | null } | null {
  const steps: string[] = name.split("/");
  let first: number = 0;
  let start: IReadingScope | null = scope;
  while (first + 1 < steps.length && steps[first] === "..") {
    start = start?.parent ?? null;
    ++first;
  }
  const [id, ...inner] = steps.slice(first) as [string, ...string[]];
  const chain: IReadingScope[] = [];
  for (let at: IReadingScope | null = start; at !== null; at = at.parent)
    chain.push(at);
  if (chain.length === 0)
    return lost("a statement in reach: nothing lies outside the staging");
  if (pass !== undefined && later !== undefined) {
    refusePass(
      "later",
      later,
      "Either pass or later",
      "Both state a pass.",
      "Remove one of both.",
    );
    return null;
  }
  if (pass !== undefined) {
    const cycles: IReadingEntry[] = [];
    for (const one of chain)
      for (const entry of childNames(one).get(id) ?? []) cycles.push(entry);
    if (cycles.length > 1) {
      Reading.addFinding(report, {
        kind: "ambiguous",
        segments,
        value: name,
        expected: "An id that one cycle in reach has",
        reason: `The cycles ${cycles.map(({ node }): string => `"${node.id}"`).join(" and ")} both have "${id}".`,
        fix: "Give one of both another id.",
      });
      return null;
    }
    const passes: readonly IReadingScope[] | undefined = cycles[0]?.inside;
    if (passes === undefined) return lost("a statement of a cycle in reach");
    const number: number = pass < 0 ? passes.length + pass : pass;
    const found: IReadingScope | undefined = passes[number];
    if (found === undefined) {
      Reading.addFinding(report, {
        kind: "range",
        segments: [...segments.slice(0, -1), "pass"],
        value: pass,
        expected: `A pass from ${-passes.length} to ${passes.length - 1}`,
        reason: `The cycle runs for ${passes.length} passes.`,
        fix: "Name a pass that runs.",
        feasible: {
          kind: "range",
          minimum: -passes.length,
          maximum: passes.length - 1,
          unit: "",
          whole: true,
        },
      });
      return null;
    }
    return descend(found);
  }
  const own: IReadingScope | undefined = chain.find(({ entries }): boolean =>
    entries.has(id),
  );
  if (own === undefined) {
    const inside = chain.some((one) => childNames(one).has(id));
    return lost(
      inside
        ? "a statement in reach: one of a group stands behind its id and a slash, one of a cycle needs its pass"
        : "a statement in reach",
    );
  }
  if (later === undefined || later === 0) return descend(own);
  const way: string[] = [];
  let at: IReadingScope = own;
  while (at.cycle === null && at.parent !== null) {
    way.push(at.holder!.node.id);
    at = at.parent;
  }
  if (at.cycle === null) {
    refusePass(
      "later",
      later,
      "A statement of a cycle around the reader",
      `"${name}" stands in no cycle.`,
      "Remove later.",
    );
    return null;
  }
  const next: IReadingScope | undefined = at.cycle.passes[at.pass + later];
  if (next === undefined)
    return { entry: at.cycle.entry, beyond: later < 0 ? "begin" : "end" };
  let target: IReadingScope = next;
  for (const step of way.reverse()) {
    const inside: IReadingScope | undefined = target.entries.get(
      step,
    )?.inside[0];
    if (inside === undefined) return chosen(later);
    target = inside;
  }
  return target.entries.has(id) ? descend(target) : chosen(later);

  function chosen(value: number): null {
    refusePass(
      "later",
      value,
      "A statement that the other pass has",
      `A choice decides whether the other pass has "${name}".`,
      "Name a statement outside the choice.",
    );
    return null;
  }

  function descend(
    from: IReadingScope,
  ): { readonly entry: IReadingEntry; readonly beyond: null } | null {
    let entry: IReadingEntry = from.entries.get(id)!;
    for (const step of inner) {
      const next: IReadingEntry | undefined = entry.node.type === "group"
        ? entry.inside[0]!.entries.get(step)
        : undefined;
      if (next === undefined)
        return lost(`a statement of the group "${entry.node.id}"`);
      entry = next;
    }
    return { entry, beyond: null };
  }

  function lost(what: string): null {
    Reading.refuseName(
      report,
      segments,
      name,
      what,
      new Set(
        chain.flatMap(({ entries }): readonly string[] =>
          Array.from(entries.keys()),
        ),
      ),
    );
    return null;
  }

  function refusePass(
    field: string,
    value: number,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    const place: Reading.ReadingPath = [...segments.slice(0, -1), field];
    Reading.addFinding(report, {
      kind: "unsupported",
      segments: place,
      value,
      expected,
      reason,
      fix,
      remedy: { at: place },
    });
  }
}

/** The first pass determines which cycles can be named with an explicit pass.
 * A name inside a group still explains a missing slash, even without a cycle.
 */
function childNames(
  scope: IReadingScope,
): ReadonlyMap<string, readonly IReadingEntry[]> {
  if (scope.children) return scope.children;
  const names = new Map<string, IReadingEntry[]>();
  for (const entry of scope.entries.values()) {
    const first = entry.inside[0];
    if (!first) continue;
    for (const id of first.entries.keys()) {
      let cycles = names.get(id);
      if (!cycles) {
        cycles = [];
        names.set(id, cycles);
      }
      if (entry.cycle !== null) cycles.push(entry);
    }
  }
  scope.children = names;
  return names;
}

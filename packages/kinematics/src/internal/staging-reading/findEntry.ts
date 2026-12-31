import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { IPassChoice } from "./IPassChoice";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";

/**
 * Find what an id means in a scope: in the scope itself first and then outward. A slash
 * leads into a group, and each leading `../` leaves one group, one pass of a cycle or one
 * group of a choice before the search begins.
 *
 * A plain name is looked up only in scopes without a label, and `@label/id` only in those
 * with that label. Every `../` leaves one scope of the same kind.
 *
 * With a pass, the first step of the name that stands in a cycle decides the cycle. The steps
 * before it are the groups around that cycle, and its own id is left out.
 *
 * @param segments The place of the name. The pass is stated beside it.
 * @returns The occurrence, `begin` or `end` for a pass before the first or after the last one
 *   of its cycle together with that cycle, or `null` with the fault in the report.
 */
export function findEntry(
  { report }: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  scope: IReadingScope,
  name: string,
  { pass, later }: IPassChoice = {},
): { readonly entry: IReadingEntry; readonly beyond: "begin" | "end" | null } | null {
  const written: readonly string[] = name.split("/");
  const label: string | null = written[0]!.startsWith("@")
    ? written[0]!.slice(1)
    : null;
  const steps: readonly string[] = label === null ? written : written.slice(1);
  let first: number = 0;
  while (first + 1 < steps.length && steps[first] === "..") ++first;
  const id: string = steps[first] ?? "";
  const around: readonly IReadingScope[] = listAround(scope);
  const alike: readonly IReadingScope[] = around.filter(
    (one): boolean => one.label === label,
  );
  const chain: readonly IReadingScope[] = alike.slice(first);
  if (chain.length === 0)
    return lost(
      label === null
        ? "a statement in reach: nothing lies outside the staging"
        : `a statement in reach: ${alike.length === 0 ? "no group and no cycle" : `only ${alike.length}`} around it has the label "${label}"`,
    );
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
    // The way to a cycle may lead through the groups around it.
    let step: number = first;
    let scopes: readonly IReadingScope[] = chain;
    let cycles: readonly IReadingEntry[] = cyclesOf(scopes, id);
    while (cycles.length === 0 && step + 1 < steps.length) {
      const group: IReadingEntry | undefined = scopes
        .find(({ entries }): boolean => entries.has(steps[step]!))
        ?.entries.get(steps[step]!);
      if (group?.node.type !== "group") break;
      scopes = [group.inside[0]!];
      cycles = cyclesOf(scopes, steps[++step]!);
    }
    if (cycles.length > 1) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "ambiguous",
        segments,
        value: name,
        expected: "An id that one cycle in reach has",
        reason: `The cycles ${cycles.map(({ node }): string => `"${node.id}"`).join(" and ")} both have "${steps[step]}".`,
        fix: "Give one of both another id.",
      });
      return null;
    }
    const passes: readonly IReadingScope[] | undefined = cycles[0]?.cycle?.passes;
    if (passes === undefined) return lost("a statement of a cycle in reach");
    const number: number = pass < 0 ? passes.length + pass : pass;
    const found: IReadingScope | undefined = passes[number];
    if (found === undefined) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
    return descend(found, step);
  }
  const own: IReadingScope | undefined = chain.find(({ entries }): boolean =>
    entries.has(id),
  );
  if (own === undefined) {
    const inside = chain.some((one) => childNames(one).has(id));
    const closed: string | null | undefined = around.find(
      (one): boolean => one.label !== label && one.entries.has(id),
    )?.label;
    if (closed !== undefined)
      return lost(
        `a statement in reach: the one here is named "${qualified(closed, id)}"`,
      );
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
  if (at.cycle === null || at.beside !== undefined) {
    refusePass(
      "later",
      later,
      "A statement of a cycle around the reader",
      `"${name}" stands in no ${at.cycle === null ? "cycle" : `pass, but ${at.beside} all of them`}.`,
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
    at: number = first,
  ): { readonly entry: IReadingEntry; readonly beyond: null } | null {
    let entry: IReadingEntry = from.entries.get(steps[at] ?? "")!;
    for (const step of steps.slice(at + 1)) {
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
    AutoMovieGeometryRigReadingOperations.refuseName(
      report,
      segments,
      name,
      what,
      new Set(
        around.flatMap((one): readonly string[] =>
          Array.from(one.entries.keys(), (known): string =>
            qualified(one.label, known),
          ),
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
    const place: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments.slice(0, -1), field];
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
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

/** A scope and all around it, from the inside outward. */
function listAround(scope: IReadingScope): readonly IReadingScope[] {
  const around: IReadingScope[] = [];
  for (let at: IReadingScope | null = scope; at !== null; at = at.parent)
    around.push(at);
  return around;
}

/** The cycles of some scopes whose passes have an id. */
function cyclesOf(
  scopes: readonly IReadingScope[],
  id: string,
): readonly IReadingEntry[] {
  return scopes.flatMap(
    (one): readonly IReadingEntry[] => childNames(one).get(id) ?? [],
  );
}

/** How an id of a scope is named from inside it. */
function qualified(label: string | null, id: string): string {
  return label === null ? id : `@${label}/${id}`;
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
    const first = entry.cycle === null
      ? entry.inside[0]
      : entry.cycle.passes[0];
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

import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingAround } from "./IReadingAround";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { BESIDE_PASSES } from "./BESIDE_PASSES";
import { addMoment } from "./addMoment";
import { drawGroup } from "./drawGroup";
import { isLateChoice } from "./isLateChoice";
import { readWinding } from "./readWinding";

/**
 * Give every occurrence of every statement its scope, its address and its number: groups are
 * opened, cycles unrolled and a choice that is decided is taken. Each instant and each pass
 * gets its moment.
 *
 * A cycle until a moment has the passes that it ran, or else those that its bounds can need.
 * Before these were counted it has one.
 *
 * @param around What the statements take from what they stand in. The numbers go on from
 *   those that the reading has.
 */
export function listStatements(
  reading: IReading,
  declared: readonly IAutoMovieStagingStatement[],
  place: Reading.ReadingPath,
  around: IReadingAround = {
    address: { path: [], passes: [] },
    phase: 0,
    symmetries: [],
    scope: reading.top,
  },
): void {
  const { report, decisions } = reading;
  walk(declared, place, around);

  function walk(
    statements: readonly IAutoMovieStagingStatement[],
    segments: Reading.ReadingPath,
    outer: IReadingAround,
  ): void {
    statements.forEach(
      (node: IAutoMovieStagingStatement, index: number): void =>
        list(node, [...segments, index], outer),
    );
  }

  function list(
    declared: IAutoMovieStagingStatement,
    segments: Reading.ReadingPath,
    { address: { path, passes }, phase, symmetries, scope }: IReadingAround,
  ): void {
    const node = readWinding(declared);
    if (node === null) return;
    const address: IAutoMovieStagingAddress = {
      path: [...path, node.id],
      passes,
    };
    const holds: boolean = node.type === "group" ||
      node.type === "cycle" ||
      node.type === "choice";
    const groups: readonly number[] | null = node.type === "choice" && isLateChoice(node)
      ? decisions.groups(
          address,
          node.groups.map(({ id }): string => id),
        )
      : [];
    const ran: number | null = node.type === "cycle" && node.until.type === "moment"
      ? decisions.ran(
          address,
          node.members.some((member): boolean => member.phase > 0),
        )
      : 0;
    const entry: IReadingEntry = {
      node,
      segments,
      address,
      scope,
      phase,
      symmetries,
      inside: [],
      cycle: null,
      open: groups === null || ran === null,
      number: holds ? -1 : reading.numbered.length,
      moment: node.type === "choice"
        ? addMoment(reading, address, "end")
        : node.type === "instant"
          ? addMoment(
              reading,
              address,
              "at",
              node.at?.type === "second" ? node.at.second : null,
            )
          : -1,
    };
    reading.entries.push(entry);
    if (!holds) reading.numbered.push(entry);
    if (node.type === "manner") reading.manners.push(entry);
    checkId(entry);
    const inner: Omit<IReadingAround, "scope"> = { address, phase, symmetries };
    if (node.type === "group")
      walk(node.statements, [...segments, "statements"], {
        ...inner, symmetries: [...(node.symmetries ?? []), ...symmetries], scope: open(entry, 0),
      });
    if (node.type === "choice") {
      const seen = new Set<string>();
      node.groups.forEach(({ id, weight }, group: number): void => {
        Reading.checkNumber(report, [...segments, "groups", group, "weight"], weight, { above: 0 });
        checkName(id, "id", [...segments, "groups", group, "id"]);
        if (seen.has(id))
          duplicate(id, [...segments, "groups", group, "id"], "An id that no other group of the choice has", `Two groups of "${node.id}" have the id "${id}".`);
        seen.add(id);
      });
      if (node.groups.length === 0)
        empty([...segments, "groups"], "A group", "The choice has no group.");
      const taken: number = groups === null
        ? -1
        : drawGroup(
            node,
            address,
            isLateChoice(node) ? groups : [...node.groups.keys()],
          );
      if (taken >= 0) {
        const { id, statements } = node.groups[taken]!;
        walk(statements, [...segments, "groups", taken, "statements"], {
          ...inner,
          address: { path: [...address.path, id], passes },
          scope: open(entry, 0),
        });
      }
    }
    if (node.type === "cycle") listCycle(entry, node, ran);
  }

  function listCycle(
    entry: IReadingEntry,
    node: IAutoMovieStagingCycle,
    ran: number | null,
  ): void {
    const { segments, address } = entry;
    if (node.members.length === 0)
      empty([...segments, "members"], "A member", "The cycle repeats nothing.");
    const phases: readonly boolean[] = node.members.map(
      ({ phase }, member: number): boolean =>
        Reading.checkNumber(
          report,
          [...segments, "members", member, "phase"],
          phase,
          {
            least: 0,
            below: 1,
          },
        ),
    );
    if (
      node.until.type === "passes" &&
      Reading.checkNumber(report, [...segments, "until", "count"], node.until.count, { least: 1, whole: true }) === false
    )
      return;
    if (phases.includes(false)) return;
    const passes: number = node.until.type === "passes"
      ? node.until.count
      : (ran ?? decisions.needed(address) ?? 1);
    if (!Number.isSafeInteger(passes) || passes > MAX_CYCLE_PASSES) {
      Reading.addFinding(report, {
        kind: "range",
        segments:
          node.until.type === "passes"
            ? [...segments, "until", "count"]
            : [...segments, "until"],
        value: passes,
        expected: `At most ${MAX_CYCLE_PASSES} passes`,
        reason: `"${node.id}" asks for ${passes} passes, which exceeds the representable cycle limit.`,
        fix: "State fewer passes, or a longer pass duration.",
      });
      return;
    }
    const expansion = reading.expansion ??= { passes: 0 };
    const remaining = MAX_CYCLE_PASSES - expansion.passes;
    // Refuse a product of fixed counts before allocating even the outer moments.
    // Only the passes actually opened are charged, including later decisions.
    if (
      passes > remaining ||
      (passes > 1 &&
      passes * perPass(node) > remaining)
    ) {
      Reading.addFinding(report, {
        kind: "range",
        segments: [...segments, "until"],
        value: passes,
        expected: `At most ${MAX_CYCLE_PASSES} passes across the staging`,
        reason: `Opening "${node.id}" and its nested cycles exceeds the total pass limit.`,
        fix: "State fewer passes, or a longer pass duration.",
      });
      return;
    }
    expansion.passes += passes;
    const phase: number = node.members.reduce(
      (latest, member) => Math.max(latest, member.phase),
      0,
    );
    const begins: readonly number[] = Array.from(
      { length: phase > 0 && passes > 0 ? passes + 1 : passes },
      (_, before: number): number =>
        addMoment(
          reading,
          { path: address.path, passes: [...address.passes, before + 1] },
          "begin",
        ),
    );
    const opened: IReadingScope[] = [];
    entry.cycle = { entry, passes: opened, begins, phase };
    for (let pass: number = 0; pass < passes; ++pass) {
      const own: IReadingScope = open(entry, pass);
      opened.push(own);
      listMembers(entry, node.members, own);
    }
    if (passes === 0) return;
    // A member that begins with the first pass or ends with the cycle has no time beside its passes.
    listBeside("before", ({ phase: later }): boolean => later > 0);
    if (node.until.type === "passes" || node.until.pass !== "cut")
      listBeside("after", ({ phase: later }): boolean => later < phase);

    function listBeside(
      beside: "before" | "after",
      hasTime: (member: IAutoMovieStagingCycle.IMember) => boolean,
    ): void {
      const isStated = (member: IAutoMovieStagingCycle.IMember): boolean =>
        member[beside] !== undefined && hasTime(member);
      if (node.members.some(isStated) === false) return;
      listMembers(
        entry,
        node.members,
        open(entry, beside === "before" ? 0 : passes - 1, beside),
        isStated,
      );
    }
  }

  /** List what the members of a cycle state in one pass, or beside the passes. */
  function listMembers(
    { segments, address, symmetries: outer }: IReadingEntry,
    members: readonly IAutoMovieStagingCycle.IMember[],
    scope: IReadingScope,
    counts: (member: IAutoMovieStagingCycle.IMember) => boolean = (): boolean => true,
  ): void {
    const { beside, pass } = scope;
    const field: "statements" | "before" | "after" = beside ?? "statements";
    members.forEach((member, index: number): void => {
      if (counts(member) === false) return;
      walk(member[field] ?? [], [...segments, "members", index, field], {
        address: {
          path: address.path,
          passes: [...address.passes, beside === undefined ? pass : BESIDE_PASSES[beside]],
        },
        phase: member.phase,
        symmetries: [...(member.symmetries ?? []), ...outer],
        scope,
      });
    });
  }

  function open(
    entry: IReadingEntry,
    pass: number,
    beside?: "before" | "after",
  ): IReadingScope {
    const scope: IReadingScope = {
      parent: entry.scope,
      holder: entry,
      label:
        entry.node.type === "group" || entry.node.type === "cycle"
          ? (entry.node.label ?? null)
          : null,
      entries: new Map(),
      cycle: entry.cycle,
      pass,
      ...(beside && { beside }),
    };
    entry.inside.push(scope);
    return scope;
  }

  function checkId(entry: IReadingEntry): void {
    const { node, segments, scope, address } = entry;
    const { id } = node;
    checkName(id, "id", [...segments, "id"]);
    if ((node.type === "group" || node.type === "cycle") && node.label !== undefined)
      checkName(node.label, "label", [...segments, "label"]);
    // Each pass and each chosen group has its own scope. A leading ../ names the outer one.
    const first: IReadingEntry | undefined = scope.entries.get(id);
    if (first === undefined) {
      scope.entries.set(id, entry);
      scope.children = undefined;
      if (scope.parent) scope.parent.children = undefined;
    } else duplicate(id, [...segments, "id"], "An id that no other statement in this scope has", `"${address.path.join("/")}" has the id of the statement at ${first.segments.join(".")}.`);
  }

  /** Keep the signs of a path out of a name, so that a path has one meaning. */
  function checkName(
    name: string,
    what: "id" | "label",
    segments: Reading.ReadingPath,
  ): void {
    if (name.includes("/"))
      Reading.addFinding(report, {
        kind: "range", segments, value: name, expected: what === "id" ? "An id without a slash" : "A label without a slash",
        reason: what === "id" ? "A slash stands between the id of a group and that of a statement in it." : "A slash stands between a label and an id.",
        fix: "Take another sign.",
      });
    if (name.startsWith("@"))
      Reading.addFinding(report, {
        kind: "range", segments, value: name, expected: what === "id" ? "An id that does not begin with @" : "A label that does not begin with @",
        reason: "A name that begins with @ leads through a label.", fix: "Take another sign.",
      });
    if (what === "label" && name === "")
      Reading.addFinding(report, {
        kind: "missing", segments, expected: "A label with a sign at least",
        reason: "An empty label names no group and no cycle.", fix: "Give it a name, or remove the label.",
      });
  }

  function duplicate(
    value: string,
    segments: Reading.ReadingPath,
    expected: string,
    reason: string,
  ): void {
    Reading.addFinding(report, {
      kind: "duplicate",
      segments,
      value,
      expected,
      reason,
      fix: "Give one of both another id.",
    });
  }

  function empty(
    segments: Reading.ReadingPath,
    what: string,
    reason: string,
  ): void {
    Reading.addFinding(report, {
      kind: "missing",
      segments,
      expected: `${what} at least`,
      reason,
      fix: "State one, or remove the statement.",
    });
  }
}

/** Maximum number of cycle passes that can be unrolled into explicit statement entries. */
const MAX_CYCLE_PASSES: number = 100_000;

/** A pass and the fixed passes it must open, irrespective of choices or timing. */
function perPass(cycle: IAutoMovieStagingCycle): number {
  let count = 1;
  for (const member of cycle.members) visit(member.statements);
  return count;

  function visit(statements: readonly IAutoMovieStagingStatement[]): void {
    for (const node of statements) {
      if (node.type === "group") visit(node.statements);
      if (node.type === "cycle" && node.until.type === "passes")
        count += node.until.count * perPass(node);
    }
  }
}

import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingAround } from "./IReadingAround";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { MAX_CYCLE_PASSES } from "./MAX_CYCLE_PASSES";
import { BESIDE_PASSES } from "./BESIDE_PASSES";
import { addMoment } from "./addMoment";
import { addressKey } from "./addressKey";
import { drawGroup } from "./drawGroup";
import { isLateChoice } from "./isLateChoice";
import { memberDrawId } from "./memberDrawId";
import { memberScope } from "./memberScope";
import { readNumber } from "./readNumber";
import { unrollExclusions } from "./unrollExclusions";

/**
 * Give every occurrence of every statement its scope, its address and its number: groups are
 * opened, cycles unrolled and a choice that is decided is taken. Each instant and each pass
 * gets its moment.
 *
 * A cycle until a moment has the passes that it ran, or else those that its bounds can need.
 * Before these were counted it has one.
 *
 * A goal whose whole turns are still to be counted is listed. {@link settleWindings} leaves it out
 * where it has none.
 *
 * @param around What the statements take from what they stand in. The numbers go on from
 *   those that the reading has.
 * @param outline For phase inputs, list each member's declarations once without
 *   expanding its repeats. Keep the enclosing pass addresses of the requested cycle.
 */
export function listStatements(
  reading: IReading,
  declared: readonly IAutoMovieStagingStatement[],
  place: AutoMovieGeometryRigReadingOperations.ReadingPath,
  around: IReadingAround = {
    address: { path: [], passes: [] },
    phase: 0,
    symmetries: [],
    scope: reading.top,
  },
  outline?: IAutoMovieStagingAddress,
): void {
  const { report, decisions } = reading;
  const first: number = reading.entries.length;
  const numbered: number = reading.numbered.length;
  const manners: number = reading.manners.length;
  const moments: number = reading.moments.length;
  const unphased: readonly number[] = [];
  let context: IReading | undefined;
  let cycles: Map<string, IReadingEntry> | undefined;
  walk(declared, place, around);
  // An exclusion can come in every pass of a cycle that is listed behind its relation.
  for (let index: number = first; index < reading.entries.length; ++index) {
    const entry: IReadingEntry = reading.entries[index]!;
    if (entry.node.type === "relation" && entry.node.except !== undefined)
      entry.exclusions = unrollExclusions(reading, entry, entry.node.except, report);
  }

  /** A phase can read a body inside the cycle or a manner declared after it. */
  function readPhase(
    address: IAutoMovieStagingAddress,
    at: AutoMovieGeometryRigReadingOperations.ReadingPath,
    member: IAutoMovieStagingCycle.IMember,
  ): number {
    const { phase: stated } = member;
    const bounds: AutoMovieGeometryRigReadingOperations.INumberBounds = { least: 0, below: 1 };
    if (typeof stated === "number") {
      AutoMovieGeometryRigReadingOperations.checkNumber(report, at, stated, bounds);
      return stated;
    }
    const key: string = addressKey(address);
    const known: IReadingEntry | undefined = cycles?.get(key);
    if (context && known) return sample(context, known);
    // Keep the declaration index private. Only number inputs, their findings
    // and the shared values they bind belong to the actual reading.
    const scope: IReadingScope = { ...around.scope, entries: new Map(), children: undefined };
    const names: IReading = {
      ...reading,
      report: AutoMovieGeometryRigReadingOperations.openReport(),
      top: around.scope === reading.top ? scope : reading.top,
      entries: reading.entries.slice(0, first),
      numbered: reading.numbered.slice(0, numbered),
      manners: reading.manners.slice(0, manners),
      moments: reading.moments.slice(0, moments),
      order: null,
      closed: false,
      mannerTargets: undefined,
      shared: reading.shared ??= new Map(),
      tableRows: reading.tableRows ??= new Map(),
    };
    listStatements(names, declared, place, { ...around, scope }, address);
    cycles = new Map();
    for (let i: number = first; i < names.entries.length; ++i) {
      const one: IReadingEntry = names.entries[i]!;
      if (one.node.type === "cycle") cycles.set(addressKey(one.address), one);
    }
    context = { ...names, report };
    return sample(context, cycles.get(key)!);

    function sample(names: IReading, owner: IReadingEntry): number {
      const inside: IReadingScope[] = [memberScope(owner.inside[0]!, member.statements)];
      // Keep the array index in findings only. Unkeyed operands follow the member.
      let id: string | undefined;
      return readNumber(names, { ...owner, inside }, at, stated, bounds, (path): string => {
        id ??= memberDrawId(member);
        return JSON.stringify(["members", id, "phase", ...path.slice(at.length)]);
      });
    }
  }

  function walk(
    statements: readonly IAutoMovieStagingStatement[],
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    outer: IReadingAround,
  ): void {
    statements.forEach(
      (node: IAutoMovieStagingStatement, index: number): void =>
        list(node, [...segments, index], outer),
    );
  }

  function list(
    node: IAutoMovieStagingStatement,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    { address: { path, passes }, phase, symmetries, scope }: IReadingAround,
  ): void {
    reading.onOccurrence?.();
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
    const before: number = report.errors.length;
    const phases: readonly number[] = node.type === "cycle" && !outline
      ? node.members.map((member, index: number): number =>
          readPhase(address, [...segments, "members", index, "phase"], member),
        )
      : unphased;
    const valid: boolean = report.errors.length === before;
    const latest: number = phases.length === 0 ? 0 :
      phases.reduce((max, value) => Math.max(max, value), 0);
    const ran: number | null = !outline && node.type === "cycle" && node.until.type === "moment"
      ? decisions.ran(address, latest > 0)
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
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "groups", group, "weight"], weight, { above: 0 });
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
    if (node.type === "cycle") {
      if (outline) {
        const ancestor: boolean = address.path.length < outline.path.length &&
          address.path.every((id, i) => id === outline.path[i]);
        const pass: number = ancestor ? outline.passes[passes.length]! : 0;
        const beside = pass === BESIDE_PASSES.before ? "before"
          : pass === BESIDE_PASSES.after ? "after" : undefined;
        const begin: number = addMoment(reading, address, "begin");
        entry.cycle = { entry, passes: [], begins: [begin], phase: 0 };
        const own: IReadingScope = open(entry, 0, beside);
        entry.cycle.passes.push(own);
        listMembers(entry, node.members, phases, own, pass);
      } else listCycle(entry, node, ran, phases, latest, valid);
    }
  }

  function listCycle(
    entry: IReadingEntry,
    node: IAutoMovieStagingCycle,
    ran: number | null,
    phases: readonly number[],
    phase: number,
    valid: boolean,
  ): void {
    const { segments, address } = entry;
    if (node.members.length === 0)
      empty([...segments, "members"], "A member", "The cycle repeats nothing.");
    if (
      node.until.type === "passes" &&
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "until", "count"], node.until.count, { least: 1, whole: true }) === false
    )
      return;
    if (!valid) return;
    const passes: number = node.until.type === "passes"
      ? node.until.count
      : (ran ?? decisions.needed(address) ?? 1);
    if (!Number.isSafeInteger(passes) || passes > MAX_CYCLE_PASSES) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
    reading.expansion ??= { passes: 0 };
    const expansion = reading.expansion;
    const remaining = MAX_CYCLE_PASSES - expansion.passes;
    // Refuse a product of fixed counts before allocating even the outer moments.
    // Only the passes actually opened are charged, including later decisions.
    if (
      passes > remaining ||
      (passes > 1 &&
      passes * perPass(node, reading.debit) > remaining)
    ) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range",
        segments: [...segments, "until"],
        value: passes,
        expected: `At most ${MAX_CYCLE_PASSES} passes across the staging`,
        reason: `Opening "${node.id}" and its nested cycles exceeds the total pass limit.`,
        fix: "State fewer passes, or a longer pass duration.",
      });
      return;
    }
    if (node.until.type === "moment") reading.debit?.("occurrences", passes);
    expansion.passes += passes;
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
      listMembers(entry, node.members, phases, own, pass);
    }
    if (passes === 0) return;
    // A member that begins with the first pass or ends with the cycle has no time beside its passes.
    listBeside("before", (later): boolean => later > 0);
    if (node.until.type === "passes" || node.until.pass !== "cut")
      listBeside("after", (later): boolean => later < phase);

    function listBeside(
      beside: "before" | "after",
      hasTime: (later: number) => boolean,
    ): void {
      const isStated = (member: IAutoMovieStagingCycle.IMember, index: number): boolean =>
        member[beside] !== undefined && hasTime(phases[index]!);
      if (node.members.some(isStated) === false) return;
      listMembers(
        entry,
        node.members,
        phases,
        open(entry, beside === "before" ? 0 : passes - 1, beside),
        BESIDE_PASSES[beside],
        isStated,
      );
    }
  }

  /** List what the members of a cycle state in one pass, or beside the passes. */
  function listMembers(
    { segments, address, symmetries: outer }: IReadingEntry,
    members: readonly IAutoMovieStagingCycle.IMember[],
    phases: readonly number[],
    scope: IReadingScope,
    pass: number,
    counts: (member: IAutoMovieStagingCycle.IMember, index: number) => boolean = (): boolean => true,
  ): void {
    const field: "statements" | "before" | "after" = scope.beside ?? "statements";
    members.forEach((member, index: number): void => {
      if (counts(member, index) === false) return;
      walk(member[field] ?? [], [...segments, "members", index, field], {
        address: {
          path: address.path,
          passes: [...address.passes, pass],
        },
        phase: phases[index] ?? 0,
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
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): void {
    if (name.includes("/"))
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range", segments, value: name, expected: what === "id" ? "An id without a slash" : "A label without a slash",
        reason: what === "id" ? "A slash stands between the id of a group and that of a statement in it." : "A slash stands between a label and an id.",
        fix: "Take another sign.",
      });
    if (name.startsWith("@"))
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range", segments, value: name, expected: what === "id" ? "An id that does not begin with @" : "A label that does not begin with @",
        reason: "A name that begins with @ leads through a label.", fix: "Take another sign.",
      });
    if (what === "label" && name === "")
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "missing", segments, expected: "A label with a sign at least",
        reason: "An empty label names no group and no cycle.", fix: "Give it a name, or remove the label.",
      });
  }

  function duplicate(
    value: string,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    expected: string,
    reason: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "duplicate",
      segments,
      value,
      expected,
      reason,
      fix: "Give one of both another id.",
    });
  }

  function empty(
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
    what: string,
    reason: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "missing",
      segments,
      expected: `${what} at least`,
      reason,
      fix: "State one, or remove the statement.",
    });
  }
}

/** A pass and the fixed passes it must open, irrespective of choices or timing. */
function perPass(cycle: IAutoMovieStagingCycle, debit: IReading["debit"]): number {
  let count = 1;
  for (const member of cycle.members) visit(member.statements);
  return count;

  function visit(statements: readonly IAutoMovieStagingStatement[]): void {
    for (const node of statements) {
      debit?.("operations");
      if (node.type === "group") visit(node.statements);
      if (node.type === "cycle" && node.until.type === "passes")
        count += node.until.count * perPass(node, debit);
    }
  }
}

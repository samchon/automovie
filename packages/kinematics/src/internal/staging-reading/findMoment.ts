import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieNumberTable,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IOwnEdge } from "./IOwnEdge";
import type { IReading } from "./IReading";
import type { IReadingCycle } from "./IReadingCycle";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { addDuration } from "./addDuration";
import { addMoment } from "./addMoment";
import { findCallers } from "./findCallers";
import { findEntry } from "./findEntry";
import { isLateChoice } from "./isLateChoice";
import { momentFields } from "./momentFields";
import { operandReader } from "./operandReader";
import { ownMomentKey } from "./ownMomentKey";
import { readMoment } from "./readMoment";
import { readTableRows } from "./readTableRows";

/**
 * Find the number of the moment that a reference means. An offset, or a share of a time,
 * makes a moment of its own once and is tied to its origin.
 *
 * A statement in a group that is called off owns its begin and its end, and a choice that
 * waits for its condition owns its begin. Each is made once and stands at the moment that the
 * author named.
 *
 * @param reader The statement that names the moment.
 * @returns -1 when it was not found, with the fault in the report.
 */
export function findMoment(
  reading: IReading,
  reader: IReadingEntry,
  stated: IAutoMovieInstantReference | IOwnEdge,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
): number {
  const reference: Parameters<typeof findResolved>[2] | null = "entry" in stated
    ? stated
    : readMoment(stated, segments, operandReader(reading, reader));
  if (reference !== null)
    return findResolved(reading, reader, reference, segments);
  return reading.textual === true ? openMoment(reading, reader, stated, segments) : -1;
}

/** A moment of which the text alone tells only that it lies in the staging. */
function openMoment(
  reading: IReading,
  { address }: IReadingEntry,
  stated: IAutoMovieInstantReference | IOwnEdge,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
): number {
  // One declared place names another moment in each pass of an exclusion that comes in every one.
  const passed: string = "entry" in stated ? "" : statedKey(reading, stated);
  const key: string = ownMomentKey(address, `open ${segments.join(".")} ${passed}`);
  const known: number | undefined = reading.derived.get(key);
  if (known !== undefined) return known;
  const moment: number = addMoment(reading, address, "at");
  addDuration(reading, address, 0, moment, 0);
  reading.derived.set(key, moment);
  return moment;
}

/** A deterministic key for a declared reference, reading each number table's rows once through the cache. */
function statedKey(reading: IReading, stated: IAutoMovieInstantReference): string {
  const key = (value: unknown): string => {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return `[${value.map(key).join(",")}]`;
    const record = value as Readonly<Record<string, unknown>>;
    if (record["type"] === "table" && "by" in record && "rows" in record) {
      const table = value as IAutoMovieNumberTable;
      const rows: readonly IAutoMovieNumberTable.IRow[] = readTableRows(reading, table).rows;
      return `{table:${key(rows)},by:${JSON.stringify(table.by)},otherwise:${table.otherwise === undefined ? "" : key(table.otherwise)}}`;
    }
    const names: readonly string[] = Object.keys(record).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const parts: string[] = [];
    for (const name of names) {
      const entry: unknown = record[name];
      if (entry === undefined) continue;
      parts.push(`${JSON.stringify(name)}:${key(entry)}`);
    }
    return `{${parts.join(",")}}`;
  };
  return key(stated);
}

function findResolved(
  reading: IReading,
  reader: IReadingEntry,
  reference: NonNullable<ReturnType<typeof readMoment>> | IOwnEdge,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
): number {
  const { report } = reading;
  if ("entry" in reference)
    return reference.type === "own"
      ? partEdge(reference.entry, reference.side)
      : edgeMoment(reference.entry, reference.side);
  if (reference.type === "between") {
    if (reference.passed === "cycle") {
      const { from, to, share } = reference;
      if (
        from.type === "edge" && to.type === "edge" && from.statement === to.statement &&
        from.side === "begin" && to.side === "end" &&
        from.pass === undefined && to.pass === undefined && from.later === undefined && to.later === undefined &&
        (from.offset ?? 0) === 0 && (to.offset ?? 0) === 0
      ) {
        const owner = findEntry(
          reading,
          [...segments, "to", "statement"],
          reader.scope,
          to.statement,
        );
        if (owner === null) return -1;
        const { cycle } = owner.entry;
        const here: IPassAround | null = cycle && passAround(cycle);
        if (cycle && here && here.beside === undefined) {
          const whole: number = Math.floor(share);
          const index: number = here.pass + whole;
          const boundary = (pass: number): number => pass > cycle.passes.length
            ? cycleEdge(cycle, "end")
            : passMoment(cycle, pass, here.phase);
          const start: number = boundary(index);
          if (start < 0 || share === whole || index > cycle.passes.length)
            return start;
          const end: number = boundary(index + 1);
          return end < 0
            ? -1
            : shareMoment(start, end, share - whole, reader.address, segments);
        }
      }
      refuse(
        "passed",
        "cycle",
        "The edges of an enclosing cycle",
        "These moments do not bound one pass.",
        "Name the begin and end of the same enclosing cycle.",
      );
      return -1;
    }
    const from: number = findResolved(reading, reader, reference.from, [
      ...segments,
      "from",
    ]);
    const to: number = findResolved(reading, reader, reference.to, [
      ...segments,
      "to",
    ]);
    if (
      reference.of !== undefined &&
      !AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "of"], reference.of, { above: 0 })
    )
      return -1;
    const sound: boolean = AutoMovieGeometryRigReadingOperations.checkNumber(
      report,
      [...segments, "share"],
      reference.share,
      { least: 0, most: 1 },
    );
    return sound && from >= 0 && to >= 0
      ? shareMoment(from, to, reference.share, reader.address, segments)
      : -1;
  }
  const found = findEntry(
    reading,
    [...segments, reference.type === "instant" ? "id" : "statement"],
    reader.scope,
    reference.type === "instant" ? reference.id : reference.statement,
    reference,
  );
  if (found === null) return -1;
  if (found.beyond !== null) return cycleEdge(found.entry.cycle!, found.beyond);
  const base: number = reference.type === "instant"
    ? instantMoment(found.entry)
    : edgeMoment(found.entry, reference.side);
  const { offset = 0 } = reference;
  if (base < 0 || offset === 0) return base;
  const key: string = `${base} ${offset}`;
  if (reading.closed && !reading.derived.has(key)) {
    const alternate: number | undefined = reading.derived.get(`tie ${key}`);
    if (alternate !== undefined) {
      if (alternate < 0)
        AutoMovieGeometryRigReadingOperations.addFinding(report, {
          kind: "ambiguous", segments, value: offset,
          expected: "One moment at this offset",
          reason: "Two different interpolated moments are equally near this offset.",
          fix: "Name one of the two moments by its exact offset.",
        });
      return alternate;
    }
  }
  const foundOffset: number = derive(key, segments, (): number => {
    const owner: IAutoMovieStagingAddress | null = reading.moments[base]!.statement;
    const moment: number = addMoment(
      reading,
      owner,
      reading.moments[base]!.side,
    );
    addDuration(reading, owner, base, moment, offset, offset);
    reading.bases.set(moment, base);
    return moment;
  });
  if (!reading.closed && reading.offsetTies) {
    const offsetTie: number | undefined = reading.offsetTies.get(
      ownMomentKey(reader.address, segments.join(".")),
    );
    if (offsetTie !== undefined) {
      const moment = reading.moments[foundOffset]!;
      const known = moment.offsetTies;
      if (!known?.includes(offsetTie))
        reading.moments[foundOffset] = {
          ...moment,
          offsetTies: known === undefined
            ? [offsetTie]
            : [Math.min(known[0]!, offsetTie), Math.max(known[0]!, offsetTie)],
        };
    }
  }
  return foundOffset;

  function instantMoment({ node, moment }: IReadingEntry): number {
    if (node.type === "instant") return moment;
    refuse(
      "id",
      node.id,
      "The id of an instant",
      `"${node.id}" is a ${node.type}.`,
      "Name one of its edges.",
    );
    return -1;
  }

  function edgeMoment(entry: IReadingEntry, side: "begin" | "end"): number {
    const { node } = entry;
    if (node.type === "instant" || node.type === "group") {
      refuse(
        "statement",
        node.id,
        "A statement that lasts",
        `"${node.id}" is ${node.type === "instant" ? "an instant" : "a group"} and has no edge.`,
        node.type === "instant"
          ? "Name the instant itself."
          : "Name one of its statements.",
      );
      return -1;
    }
    if (node.type === "choice" && side === "end") return entry.moment;
    if (node.type === "cycle") {
      if (entry.cycle === null) return -1;
      const { cycle } = entry;
      const here: IPassAround | null = passAround(cycle);
      if (here === null) return cycleEdge(cycle, side);
      const { pass, phase, beside } = here;
      if (beside === "before")
        return side === "begin" ? beginOf(cycle, 0) : passMoment(cycle, 0, phase);
      if (beside === "after")
        return side === "begin"
          ? passMoment(cycle, cycle.passes.length, phase)
          : cycleEdge(cycle, "end");
      return passMoment(cycle, pass + (side === "begin" ? 0 : 1), phase);
    }
    const known: IAutoMovieResolvedStatement | undefined = entry.number < 0 || entry.part !== undefined
      ? undefined
      : reading.resolved?.[entry.number];
    if (known !== undefined) return side === "begin" ? known.from : known.to;
    // A forward reference must follow whichever interval the exact bounds select.
    if (side === "end" && node.type === "base" && node.during.atCoincidence !== undefined &&
        !reading.textual && !reading.closed)
      return derive(ownMomentKey(entry.address, side), segments, () =>
        addMoment(reading, entry.address, side),
      );
    const cached: number | undefined = reading.resolvedEdges?.get(entry)?.get(side);
    if (cached !== undefined) return cached;
    const errorsBefore: number = report.errors.length;
    const warningsBefore: number = report.warnings.length;
    const toldBefore: number = report.told.length;
    const stated = momentFields(node);
    const [name, own] = stated[side === "begin" ? 0 : 1];
    const named: number = own === null
      ? 1
      : guard(
          entry,
          name.join("."),
          node.id,
          (): number =>
            findMoment(reading, entry, own, [...entry.segments, ...name]),
        );
    const late: boolean = node.type === "choice" && isLateChoice(node);
    let result: number;
    const reserved = side === "end" && node.type === "base"
      ? reading.derived.get(ownMomentKey(entry.address, side))
      : undefined;
    if (named >= 0 && reserved !== undefined && !reading.named.has(reserved) && !reading.closed) {
      addDuration(reading, entry.address, named, reserved, 0, 0);
      reading.named.set(reserved, named);
      result = reserved;
    } else if (named < 0 || (late === false &&
      findCallers(entry).length === 0))
      result = named;
    else if (entry.part !== undefined) {
      // The first and the last part of a cut relation own its edges.
      const { entries } = entry.part.whole;
      if (side === "end") result = tiedMoment(entries.at(-1)!, side, named);
      else {
        const { from, empty } = entries[0]!.part!;
        result = from === null && !empty
          ? tiedMoment(entries[0]!, side, named)
          : named;
      }
    } else {
      // What is called off must not take the moment of another statement with it.
      result = tiedMoment(
        entry,
        own !== null && stated[0][1] === stated[1][1] ? "begin" : side,
        named,
      );
    }
    // A failed guard can be shared only once the whole occurrence has
    // returned and no other member of the cycle can change its witness.
    if (result < 0) {
      if (reading.resolvedEdges?.get(entry)?.get(`guard:${name.join(".")}`) === result)
        rememberEdge(entry, side, result);
    } else if (
      report.errors.length === errorsBefore &&
      report.warnings.length === warningsBefore &&
      report.told.length === toldBefore
    )
      rememberEdge(entry, side, result);
    return result;
  }

  /** The begin or the end of one part of a relation, and the edge itself for all that is not cut. */
  function partEdge(entry: IReadingEntry, side: "begin" | "end"): number {
    const { part, node, segments: own } = entry;
    if (part === undefined || node.type !== "relation")
      return edgeMoment(entry, side);
    const { from, to, empty } = part;
    const index: number | null = side === "begin" ? from : to;
    const isNone: boolean = empty && side === "begin";
    if (index === null && isNone === false)
      return edgeMoment(part.whole.entries[0]!, side);
    const field: "from" | "to" = side === "begin" ? "to" : "from";
    const stated: IAutoMovieInstantReference | null = index === null
      ? null
      : entry.exclusions![index]!.value[field];
    const named: number = isNone
      ? statedEdge(entry, "end")
      : stated === null
        ? 1
        : guard(
            entry,
            `except.${index}.${field}`,
            node.id,
            (): number =>
              findMoment(reading, entry, stated, [...own, "except", entry.exclusions![index!]!.origin, field]),
          );
    // A part without a time owns its begin, so that it never holds for an instant.
    return named < 0 || (isNone === false && findCallers(entry).length === 0)
      ? named
      : tiedMoment(entry, side, named);
  }

  /** The moment that the author names as the begin or the end of a statement. */
  function statedEdge(entry: IReadingEntry, side: "begin" | "end"): number {
    const [name, own] = momentFields(
      entry.node as Parameters<typeof momentFields>[0],
    )[side === "begin" ? 0 : 1];
    return own === null
      ? 1
      : guard(
          entry,
          name.join("."),
          entry.node.id,
          (): number =>
            findMoment(reading, entry, own, [...entry.segments, ...name]),
        );
  }

  /** A moment that an occurrence owns, at the second of the one that the author named. */
  function tiedMoment(
    { address }: IReadingEntry,
    side: "begin" | "end",
    named: number,
  ): number {
    return derive(ownMomentKey(address, side), segments, (): number => {
      const moment: number = addMoment(reading, address, side);
      addDuration(reading, address, named, moment, 0, 0);
      reading.named.set(moment, named);
      return moment;
    });
  }

  function cycleEdge(cycle: IReadingCycle, side: "begin" | "end"): number {
    const { entry, passes, phase } = cycle;
    const { until } = entry.node as Extract<IAutoMovieStagingStatement, { readonly type: "cycle" }>;
    if (side === "begin" || passes.length === 0) return beginOf(cycle, 0);
    return until.type === "moment" && until.pass === "cut"
      ? guard(entry, "until", entry.node.id, (): number =>
          findMoment(reading, entry, until.at, [
            ...entry.segments,
            "until",
            "at",
          ]),
        )
      : passMoment(cycle, passes.length, phase);
  }

  function passMoment(
    cycle: IReadingCycle,
    pass: number,
    phase: number,
  ): number {
    const from: number = beginOf(cycle, pass);
    if (phase === 0 || from < 0) return from;
    const to: number = beginOf(cycle, pass + 1);
    return to < 0
      ? -1
      : shareMoment(from, to, phase, cycle.entry.address, segments);
  }

  function beginOf({ entry, begins }: IReadingCycle, pass: number): number {
    const node = entry.node as Extract<IAutoMovieStagingStatement, { readonly type: "cycle" }>;
    return pass > 0
      ? begins[pass - 1]!
      : guard(entry, "from", node.id, (): number =>
          findMoment(reading, entry, node.from, [...entry.segments, "from"]),
        );
  }

  /**
   * The pass of a cycle in which the reader stands. A reader in an inner cycle has the phase of
   * the member that holds the inner cycle, not that of its own member.
   */
  function passAround(cycle: IReadingCycle): IPassAround | null {
    let { phase } = reader;
    for (
      let at: IReadingScope | null = reader.scope;
      at !== null;
      at = at.parent
    ) {
      if (at.cycle === cycle)
        return { pass: at.pass, phase, beside: at.beside };
      if (at.holder !== null) ({ phase } = at.holder);
    }
    return null;
  }

  function shareMoment(
    from: number,
    to: number,
    share: number,
    owner: IAutoMovieStagingAddress,
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ): number {
    if (share === 0 || from === to) return from;
    return share === 1
      ? to
      : derive(`${from} ${to} ${share}`, place, (): number =>
          addMoment(reading, owner, "at", null, { from, to, share }),
        );
  }

  function derive(
    key: string,
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    make: () => number,
  ): number {
    const known: number | undefined = reading.derived.get(key);
    if (known !== undefined) return known;
    if (reading.closed) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "reference",
        segments: place,
        expected: "A moment that the staging has",
        reason: "No statement of the staging names this moment, so it has no second.",
        fix: "Name a moment of the staging.",
      });
      return -1;
    }
    const moment: number = make();
    reading.derived.set(key, moment);
    return moment;
  }

  function guard(
    target: IReadingEntry,
    slot: string,
    name: string,
    find: () => number,
  ): number {
    const cacheSlot: string = `guard:${slot}`;
    const cached: number | undefined = reading.resolvedEdges?.get(target)?.get(cacheSlot);
    if (cached !== undefined) return cached;
    const { open } = reading;
    reading.openSet ??= new Set(open);
    const openSet: Set<string> = reading.openSet;
    const key: string = ownMomentKey(target.address, slot);
    if (openSet.has(key)) {
      const at: number = open.indexOf(key);
      // A self-reference always closes at its own field. Longer cycles
      // have a different closing field for each entry into the ring.
      if (at + 1 < open.length) {
        reading.cycleMembers ??= new Set();
        const members = reading.cycleMembers;
        for (let i: number = at; i < open.length; ++i) members.add(open[i]!);
      }
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "cycle",
        segments,
        value: name,
        expected: "A moment that does not depend on itself",
        reason: `The moment follows from itself through ${open.slice(at).map((one: string): string => `"${one.split(" ")[0]}"`).join(", ")}.`,
        fix: "Name an instant instead.",
      });
      return -1;
    }
    const errorsBefore: number = report.errors.length;
    const warningsBefore: number = report.warnings.length;
    const toldBefore: number = report.told.length;
    openSet.add(key);
    open.push(key);
    const moment: number = find();
    open.pop();
    openSet.delete(key);
    if (moment < 0) {
      if (!reading.cycleMembers?.has(key)) rememberEdge(target, cacheSlot, moment);
    } else if (
      report.errors.length === errorsBefore &&
      report.warnings.length === warningsBefore &&
      report.told.length === toldBefore
    )
      rememberEdge(target, cacheSlot, moment);
    return moment;
  }

  function rememberEdge(
    target: IReadingEntry,
    slot: string,
    moment: number,
  ): void {
    reading.resolvedEdges ??= new Map();
    const edges: Map<IReadingEntry, Map<string, number>> = reading.resolvedEdges;
    let slots: Map<string, number> | undefined = edges.get(target);
    if (slots === undefined) {
      slots = new Map();
      edges.set(target, slots);
    }
    slots.set(slot, moment);
  }

  function refuse(
    field: string,
    value: string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "reference",
      segments: [...segments, field],
      value,
      expected,
      reason,
      fix,
    });
  }
}

/** The pass of a cycle that stands around a reader, and the phase of the member that holds it there. */
interface IPassAround {
  readonly pass: number;
  readonly phase: number;
  readonly beside: IReadingScope["beside"];
}

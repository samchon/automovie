import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingAddress,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IMomentReader } from "./IMomentReader";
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
import { ownMomentKey } from "./ownMomentKey";
import { readMoment } from "./readMoment";

/**
 * Find the number of the moment that a reference means. An offset, or a share of a time,
 * makes a moment of its own once and is tied to its origin.
 *
 * A statement in a group that is called off owns its begin and its end, and a choice that
 * waits for its condition owns its begin. Each is made once and stands at the moment that the
 * author named.
 *
 * @returns -1 when it was not found, with the fault in the report.
 */
export function findMoment(
  reading: IReading,
  reader: IMomentReader,
  stated: IAutoMovieInstantReference | IOwnEdge,
  segments: Reading.ReadingPath,
): number {
  return findResolved(
    reading,
    reader,
    stated.type === "own" ? stated : readMoment(stated),
    segments,
  );
}

function findResolved(
  reading: IReading,
  reader: IMomentReader,
  reference: ReturnType<typeof readMoment> | IOwnEdge,
  segments: Reading.ReadingPath,
): number {
  const { report } = reading;
  if (reference.type === "own")
    return edgeMoment(reference.entry, reference.side);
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
        if (cycle && here) {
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
      !Reading.checkNumber(report, [...segments, "of"], reference.of, { above: 0 })
    )
      return -1;
    const sound: boolean = Reading.checkNumber(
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
  return derive(`${base} ${offset}`, segments, (): number => {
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
      const here: IPassAround | null = passAround(entry.cycle);
      return here === null
        ? cycleEdge(entry.cycle, side)
        : passMoment(
            entry.cycle,
            here.pass + (side === "begin" ? 0 : 1),
            here.phase,
          );
    }
    const stated = momentFields(node);
    const [name, own] = stated[side === "begin" ? 0 : 1];
    const named: number = own === null
      ? 1
      : guard(
          ownMomentKey(entry.address, name.join(".")),
          node.id,
          (): number =>
            findMoment(reading, entry, own, [...entry.segments, ...name]),
        );
    const late: boolean = node.type === "choice" && isLateChoice(node);
    if (named < 0 || (late === false &&
      findCallers(entry).length === 0))
      return named;
    // What is called off must not take the moment of another statement with it.
    const one: "begin" | "end" = own !== null && stated[0][1] === stated[1][1]
      ? "begin"
      : side;
    return derive(ownMomentKey(entry.address, one), segments, (): number => {
      const moment: number = addMoment(reading, entry.address, one);
      addDuration(reading, entry.address, named, moment, 0, 0);
      reading.named.set(moment, named);
      return moment;
    });
  }

  function cycleEdge(cycle: IReadingCycle, side: "begin" | "end"): number {
    const { entry, passes, phase } = cycle;
    const { until } = entry.node as Extract<IAutoMovieStagingStatement, { readonly type: "cycle" }>;
    if (side === "begin" || passes.length === 0) return beginOf(cycle, 0);
    return until.type === "moment" && until.pass === "cut"
      ? guard(ownMomentKey(entry.address, "until"), entry.node.id, (): number =>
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
      : guard(ownMomentKey(entry.address, "from"), node.id, (): number =>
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
      if (at.cycle === cycle) return { pass: at.pass, phase };
      if (at.holder !== null) ({ phase } = at.holder);
    }
    return null;
  }

  function shareMoment(
    from: number,
    to: number,
    share: number,
    owner: IAutoMovieStagingAddress,
    place: Reading.ReadingPath,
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
    place: Reading.ReadingPath,
    make: () => number,
  ): number {
    const known: number | undefined = reading.derived.get(key);
    if (known !== undefined) return known;
    if (reading.closed) {
      Reading.addFinding(report, {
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

  function guard(key: string, name: string, find: () => number): number {
    const { open } = reading;
    const at: number = open.indexOf(key);
    if (at >= 0) {
      Reading.addFinding(report, {
        kind: "cycle",
        segments,
        value: name,
        expected: "A moment that does not depend on itself",
        reason: `The moment follows from itself through ${open.slice(at).map((one: string): string => `"${one.split(" ")[0]}"`).join(", ")}.`,
        fix: "Name an instant instead.",
      });
      return -1;
    }
    open.push(key);
    const moment: number = find();
    open.pop();
    return moment;
  }

  function refuse(
    field: string,
    value: string,
    expected: string,
    reason: string,
    fix: string,
  ): void {
    Reading.addFinding(report, {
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
}

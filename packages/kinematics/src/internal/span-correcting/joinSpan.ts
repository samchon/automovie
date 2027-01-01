import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { findingsOf } from "../finding-placing/findingsOf";
import { delaysOfFrame } from "../frame-owners/delaysOfFrame";
import type { ILocked } from "../joint-keeping/ILocked";
import { holdLocks } from "../joint-keeping/holdLocks";
import { readPose } from "../frame-moving/readPose";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { playMovement } from "../leg-solving/playMovement";
import { findPieces } from "../pose-joining/findPieces";
import { rootSections } from "../root-carrying/rootSections";
import { worldHeldRoots } from "../root-carrying/worldHeldRoots";
import { sourcesOfSection } from "../root-carrying/sourcesOfSection";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISwing } from "./ISwing";
import { boundContactRates } from "./boundContactRates";
import { correctionRoots } from "./correctionRoots";
import { easeHeldRates } from "./easeHeldRates";
import { findSwings } from "./findSwings";
import { keepFreeKeys } from "./keepFreeKeys";
import { layFree } from "./layFree";

/**
 * Join the solved seconds of a span to the difference from the movement below it.
 *
 * It grows out of nothing at the begin of the span and is nothing again at its end, also where a
 * body begins or ceases to exist. Only where something is missed at that very second, there is no
 * time to grow in, and the difference is whole there.
 *
 * A root is joined for each holder by itself, because its axes change with the holder. Where
 * nothing is solved at the second of that change, the difference is nothing there.
 *
 * A second whose rate changes at once is left with another rate than it is reached.
 *
 * There is always a difference. What the poses do not give for it is told, and an answer of a span
 * that is joined again takes its findings with it.
 *
 * @param below The movement of all bodies without this span.
 */
export function joinSpan(
  timed: ITimed,
  { interval, violated, unknowns, between }: Pick<IAutoMovieResolvedSpan, "interval" | "violated" | "unknowns"> & {
    /** A lifted frame has to stay clear between the solved seconds, even at a base key. */
    readonly between?: "clear";
  },
  below: readonly IAutoMovieResolvedPieces[],
  solved: readonly ISolvedKnot[],
  movement?: IMovement,
  permission: ReturnType<typeof correctionRoots> = correctionRoots(timed, unknowns),
): IJoined {
  const { passes, staging, schedule } = timed;
  const corrections: IAutoMovieResolvedPieces[] = [];
  const swings: ISwing[] = [];
  const findings: IPasses.IFinding[] = [];
  const knots: readonly ISolvedKnot[] = [...solved].sort(
    (a, b) => a.second - b.second,
  );
  const at = (second: number, after: boolean): number => {
    let start: number = 0;
    let end: number = knots.length;
    while (start < end) {
      const middle: number = Math.floor((start + end) / 2);
      const value: number = knots[middle]!.second;
      if (value < second || (after && value === second)) start = middle + 1;
      else end = middle;
    }
    return start;
  };
  const isSolved = (second: number): boolean => knots[at(second, false)]?.second ===
    second;
  const original: Map<IAutoMovieResolvedPieces, number> = new Map();
  let scanned: number = 0;
  // Only the final replay enters this lookup. Keep the first identity, including when a piece occurs twice.
  const enteringPiece = (
    kept: IMadeMovement.IKept,
    part: IAutoMovieResolvedPieces,
  ): IAutoMovieResolvedPieces => {
    let index: number | undefined = original.get(part);
    while (index === undefined && scanned < kept.pieces.length) {
      const next = kept.pieces[scanned]!;
      if (!original.has(next)) original.set(next, scanned);
      if (next === part) index = scanned;
      ++scanned;
    }
    return index !== undefined && typeof kept.sections[index]?.by === "number"
      ? kept.given[index]!
      : part;
  };
  let previousBase: readonly IAutoMovieResolvedPieces[] | undefined;
  let lookup: ReturnType<typeof findPieces.reader> | undefined;
  let frameBase: readonly IAutoMovieResolvedPieces[] | undefined;
  let frameReader: ReturnType<typeof findPieces.prepare>["at"] | undefined;
  const frameAt = (sequence: readonly IAutoMovieResolvedPieces[]): ReturnType<typeof findPieces.prepare>["at"] => {
    if (frameBase !== sequence) {
      frameBase = sequence;
      frameReader = findPieces.prepare(sequence).at;
    }
    return frameReader!;
  };
  let heldRoots: ReturnType<typeof worldHeldRoots> | undefined;
  const relationHeld = (body: number, second: number): boolean => {
    heldRoots ??= worldHeldRoots(timed);
    const list = heldRoots.get(body);
    if (list === undefined || list.length === 0) return false;
    let [low, high] = [0, list.length - 1];
    while (low <= high) {
      const middle = (low + high) >>> 1;
      const interval = list[middle]!;
      if (second < interval.start) high = middle - 1;
      else if (second > interval.end) low = middle + 1;
      else return true;
    }
    return false;
  };
  const joinPart = (
    base: readonly IAutoMovieResolvedPieces[],
    sequence: readonly IAutoMovieResolvedPieces[],
    body: number,
    life: IAutoMovieMotionInterval,
    within: IAutoMovieMotionInterval,
    unknown: IAutoMovieResolvedPart.IUnknown,
    time: IAutoMovieMotionInterval,
    holder: number,
    out: IMovement.ICorrection[],
    kept?: IMadeMovement.IKept,
  ): void => {
    // A border between two holders keeps its whole difference when it is a solved second. So does the begin or the
    // end of a life, because no movement goes on beyond it into which the difference would have to pass.
    // A contact on the cut can change velocity without changing the
    // pose or anything on the completed side of the cut.
    const keepsRate = (second: number, landing: boolean): boolean => {
      if (unknown.root) {
        if (between === "clear") return false;
        if (relationHeld(body, second)) return true;
        const knot = knots[at(second, false)];
        if (knot?.second !== second || !knot.before) return false;
        const framePieces = frameAt(sequence);
        const left = readPose({
          passes: timed.passes, staging: timed.staging, pieces: sequence, framePieces,
          bodies: [body], second, side: "left",
        });
        const right = readPose({
          passes: timed.passes, staging: timed.staging, pieces: sequence, framePieces,
          bodies: [body], second, side: "right",
        });
        if (!left.success || !right.success) return false;
        const [a, b] = [
          left.value.bodies.find((one) => one.body === body),
          right.value.bodies.find((one) => one.body === body),
        ];
        if (a === undefined || b === undefined) return false;
        const differs = (
          first: { readonly x: number; readonly y: number; readonly z: number },
          other: { readonly x: number; readonly y: number; readonly z: number },
        ): boolean => first.x !== other.x || first.y !== other.y || first.z !== other.z;
        const sign = a.root.rotation.x * b.root.rotation.x + a.root.rotation.y * b.root.rotation.y +
          a.root.rotation.z * b.root.rotation.z + a.root.rotation.w * b.root.rotation.w < 0 ? -1 : 1;
        const rates = a.velocity === null || b.velocity === null
          ? a.velocity !== b.velocity
          : differs(a.velocity.linear, b.velocity.linear) ||
            differs(a.velocity.angular, b.velocity.angular);
        return differs(a.root.position, b.root.position) ||
          a.root.rotation.x !== sign * b.root.rotation.x ||
          a.root.rotation.y !== sign * b.root.rotation.y ||
          a.root.rotation.z !== sign * b.root.rotation.z ||
          a.root.rotation.w !== sign * b.root.rotation.w ||
          rates;
      }
      if (between === "clear") return false;
      const knot = knots[at(second, false)];
      if (knot?.second !== second || !knot.before) return false;
      const left = knot.before.bodies.find((one) => one.body === body);
      const right = knot.pose.bodies.find((one) => one.body === body);
      if (!left?.rates || !right?.rates ||
        !unknown.coordinates.some((axis) => left.rates![axis] !== right.rates![axis])) return false;
      const side = landing ? "right" : "left";
      if (!lookup || previousBase !== base) {
        previousBase = base;
        lookup = findPieces.reader(base);
      }
      const part = lookup(body, second, side);
      if (!part) return false;
      const value = new Float64Array(1);
      return unknown.coordinates.every((axis) => {
        const curve = part.coordinates[axis];
        if (curve) AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, null, 0);
        else value[0] = part.still[axis]!;
        return value[0] === left.values[axis] && value[0] === right.values[axis];
      });
    };
    const grows: boolean = time.start === within.start &&
      (time.start !== life.start ||
      (violated.start > time.start && !isSolved(time.start))) && !keepsRate(time.start, true);
    const fades: boolean = time.end === within.end &&
      (time.end !== life.end ||
      (violated.end < time.end && !isSolved(time.end))) && !keepsRate(time.end, false);
    const selected: readonly ISolvedKnot[] = knots.slice(
      at(time.start, grows),
      at(time.end, !fades),
    );
    const own = unknown.root || between === "clear"
      ? selected
      : boundContactRates(timed, unknown, selected);
    if (own.length === 0) return;
    const holders: Int32Array = new Int32Array(staging.bodies.length).fill(-1);
    holders[body] = holder;
    const ends: AutoMovieKinematicsPoseJoining.IProps["ends"] = [
      endOf(own[0]!.second, time.start),
      endOf(own.at(-1)!.second, time.end),
    ];
    // The two sides of a solved handover share a world pose. playMovement
    // adds root corrections before joining the holders, so subtract the
    // incoming root before that join. The previous join belonged to the old
    // pose. Subtracting it too would carry its offset into the new hold.
    const entering: IMadeMovement.IKept | undefined =
      holder >= 0 && time.start > within.start && ends[0].type === "kept"
        ? kept
        : undefined;
    const one: ReturnType<typeof passes.joinPoses> = passes.joinPoses({
      staging,
      // At a border the entry of the other holder states the root in other axes.
      base: entering === undefined ? base : base.map((part) =>
        part.interval.start === time.start ? enteringPiece(entering, part) : part),
      unknowns: [unknown],
      holders,
      knots: own.map(({ second, pose, before }) => ({ second, before: before ?? null, after: pose })),
      ends,
    });
    findings.push(...findingsOf(one));
    // Where the difference grows or fades, the movement below is known at that end too.
    const known: readonly number[] = [
      ...(ends[0].type === "nothing" ? [time.start] : []),
      ...own.map(({ second }) => second),
      ...(ends[1].type === "nothing" ? [time.end] : []),
    ];
    const parts: readonly IAutoMovieResolvedPieces[] = unknown.root
      ? one.value
      : between === "clear"
        ? one.value.map((part) =>
            layFree(timed, base, part, known, movement, own, true),
          )
        : one.value.map((part) => {
            const held = easeHeldRates(
              timed,
              base,
              keepFreeKeys(timed, part),
              own,
              movement,
            );
            return layFree(
              timed,
              base,
              held,
              known,
              movement,
              own,
            );
          });
    if (ends[1].type === "nothing") {
      const fadeFrom: number = own.at(-1)!.second;
      for (const part of parts) out.push({ ...part, fadeFrom });
    } else for (const part of parts) out.push(part);
    for (const pieces of parts)
      for (
        const swing of
        findSwings(pieces, ends[0].type === "nothing", ends[1].type === "nothing")
      )
        swings.push(swing);
  };

  const coordCorrections: IAutoMovieResolvedPieces[] = [];
  const byBody = piecesByBody(below, unknowns);
  const rootEntries: {
    readonly body: number;
    readonly life: IAutoMovieMotionInterval;
    readonly within: IAutoMovieMotionInterval;
  }[] = [];
  for (const { body, root, coordinates } of unknowns) {
    const life: IAutoMovieMotionInterval = {
      start: schedule.seconds[staging.bodies[body]!.from]!,
      end: schedule.seconds[staging.bodies[body]!.to]!,
    };
    const within: IAutoMovieMotionInterval = {
      start: Math.max(interval.start, life.start),
      end: Math.min(interval.end, life.end),
    };
    if (coordinates.length > 0) {
      // The solve sees physical stops, but playMovement adds the difference to
      // the original sum before braking again. Subtract that same sum here.
      const before: ReadonlyMap<number, IAutoMovieStagedCurve> | undefined =
        movement?.made?.beforeStops?.get(body);
      const base: readonly IAutoMovieResolvedPieces[] =
        before === undefined || !coordinates.some((one) => before.has(one))
          ? byBody(body)
          : byBody(body).map((part) => {
              const curves = [...part.coordinates];
              for (const [axis, curve] of before) curves[axis] = curve;
              return { ...part, coordinates: curves };
            });
      // Keep the common join for unrestricted joints. A coordinate
      // owned by a base must return to that base on each occupied side.
      const full: number[] = [];
      for (const axis of coordinates) {
        const sections = permission.free(body, within, axis);
        if (sections.length === 1 && sections[0] === within) full.push(axis);
        else for (const time of sections)
          joinPart(base, base, body, life, time, {
            body, root: false, coordinates: Int32Array.of(axis),
          }, time, -1, coordCorrections);
      }
      if (full.length > 0)
        joinPart(base, base, body, life, within, {
          body, root: false, coordinates: full.length === coordinates.length ? coordinates : Int32Array.from(full),
        }, within, -1, coordCorrections);
    }
    if (root) {
      let rootStart: number = within.start;
      let rootEnd: number = within.end;
      if (movement !== undefined) {
        for (const mass of movement.masses) {
          // A mass that only shares the weight does not carry the root.
          if (mass.leads === false || !mass.bodies.includes(body)) continue;
          if (mass.interval.end <= violated.start)
            rootStart = Math.max(rootStart, mass.interval.end);
          if (mass.interval.start >= violated.end)
            rootEnd = Math.min(rootEnd, mass.interval.start);
        }
      }
      if (rootStart <= rootEnd)
        for (const time of permission.free(body, { start: rootStart, end: rootEnd }))
          rootEntries.push({ body, life, within: time });
    }
  }
  for (const part of coordCorrections) corrections.push(part);

  // When inner coordinate corrections can causally move a bearer (or held body's own attachment)
  // over a held root section in the same span, replay only those dependent coordinate corrections
  // through carryRoots so the root difference is measured against the post-coordinate carried base.
  let rootBase: readonly IAutoMovieResolvedPieces[] = below;
  let kept: IMadeMovement.IKept | undefined = movement?.made?.kept;
  if (
    movement !== undefined &&
    coordCorrections.length > 0 &&
    rootEntries.length > 0
  ) {
    const dependent: readonly IAutoMovieResolvedPieces[] = dependentCoordCorrections(
      timed,
      below,
      movement,
      coordCorrections,
      rootEntries,
      byBody,
    );
    if (dependent.length > 0) {
      const replayed = playMovement(timed, {
        ...movement,
        corrections: [...movement.corrections, ...dependent],
      });
      if (replayed.success) {
        rootBase = replayed.value.pieces;
        kept = replayed.value.made?.kept;
      }
    }
  }
  const roots = rootBase === below
    ? byBody
    : piecesByBody(rootBase, rootEntries);
  for (const { body, life, within } of rootEntries) {
    const parts = roots(body);
    // A normal handover partitions time. For a zero-length or overlapping entry keep all covering
    // pieces in their original order so the two sides of the boundary see the same base as before.
    const partition: boolean = parts.every(({ interval: time }, i) =>
      time.start < time.end && (i === 0 || parts[i - 1]!.interval.end <= time.start));
    for (const [unknown, time, holder, part] of holdersOf(
      parts,
      body,
      within,
    )) {
      const base = partition && time.start < time.end
        ? [part]
        : parts.filter((one) => covers(one.interval, time));
      joinPart(
        base,
        rootBase,
        body,
        life,
        within,
        unknown,
        time,
        holder,
        corrections,
        kept,
      );
    }
  }

  return { corrections, swings, findings };
}

/**
 * Filter `coordCorrections` to those that can causally affect at least one held root section
 * of `rootEntries` through `carryRoots`, `keepHolders`, or `layRolling`. A shared grip
 * reads its bearer even when the movement is written in the world.
 */
function dependentCoordCorrections(
  timed: ITimed,
  below: readonly IAutoMovieResolvedPieces[],
  movement: IMovement,
  coordCorrections: readonly IAutoMovieResolvedPieces[],
  rootEntries: readonly {
    readonly body: number;
    readonly within: IAutoMovieMotionInterval;
  }[],
  byBody: (body: number) => readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const activeCoords: readonly IAutoMovieResolvedPieces[] = coordCorrections.filter(
    (one) => one.coordinates.some((curve) => curve !== null),
  );
  if (activeCoords.length === 0) return [];
  const heldSections: (readonly [number, IAutoMovieMotionInterval, number])[] =
    rootEntries.flatMap(({ body, within }) =>
      holdersOf(byBody(body), body, within)
        .filter(([, , holder]) => holder >= 0)
        .map(([, time, holder]) => [body, time, holder] as const),
    );
  const windows = new Map<number, IAutoMovieMotionInterval[]>();
  for (const { body, within } of rootEntries) {
    const list = windows.get(body);
    if (list) list.push(within);
    else windows.set(body, [within]);
  }
  if (timed.holders.some(({ body, holder, relations }) =>
    holder === -1 && relations.length > 1 && windows.has(body),
  )) {
    const sections = movement.made?.carried.sections.map(({ section }) => section) ??
      rootSections(timed, true);
    for (const section of sections) {
      const { body, holder, by, interval } = section;
      if (
        holder !== -1 ||
        typeof by !== "number" ||
        sourcesOfSection(timed.staging, section).length === 0
      )
        continue;
      for (const within of windows.get(body) ?? []) {
        const start: number = Math.max(interval.start, within.start);
        const end: number = Math.min(interval.end, within.end);
        if (start < end) heldSections.push([body, { start, end }, by]);
      }
    }
  }
  if (heldSections.length === 0) return [];

  const { staging, reads, holders, schedule, rolling } = timed;
  const needed: Set<IAutoMovieResolvedPieces> = new Set();
  let locks: readonly ILocked[] | null = null;
  const readLocks = (): readonly ILocked[] => {
    locks ??= movement.locks ?? holdLocks(timed, below);
    return locks;
  };
  const holdersByBody: Map<number, Int32Array[]> = new Map();
  for (const held of holders) {
    let list: Int32Array[] | undefined = holdersByBody.get(held.body);
    if (list === undefined) {
      list = [];
      holdersByBody.set(held.body, list);
    }
    list.push(held.relations);
  }
  const rollingBodies: ReadonlySet<number> = new Set(
    rolling.layers.map((layer) => layer.body),
  );
  const runsByBody: Map<number, (readonly IAutoMovieResolvedPieces[])[]> = new Map();
  for (const { run } of movement.runs) {
    const seenInRun: Set<number> = new Set();
    for (const piece of run.pieces) {
      if (seenInRun.has(piece.body)) continue;
      seenInRun.add(piece.body);
      let list = runsByBody.get(piece.body);
      if (list === undefined) {
        list = [];
        runsByBody.set(piece.body, list);
      }
      list.push(run.pieces);
    }
  }

  // The carrier closure belongs to the held body and the statement.
  // A change of interval can change which corrections reach it, never
  // which other frames its holder reads.
  const groups = new Map<number, Map<number, IAutoMovieMotionInterval[]>>();
  for (const [body, time, holder] of heldSections) {
    let byHolder = groups.get(body);
    if (!byHolder) {
      byHolder = new Map();
      groups.set(body, byHolder);
    }
    const list = byHolder.get(holder);
    if (list) list.push(time);
    else byHolder.set(holder, [time]);
  }
  for (const [heldBody, group] of groups) for (const [holder, times] of group) {
    const carriers: Set<number> = new Set([heldBody]);
    const queue: number[] = [heldBody];
    const seenStatements: Set<number> = new Set();
    const addCarrier = (body: number): void => {
      if (carriers.has(body)) return;
      carriers.add(body);
      queue.push(body);
    };
    const addStatement = (number: number): void => {
      if (seenStatements.has(number)) return;
      seenStatements.add(number);
      const resolved = staging.statements[number];
      if (resolved !== undefined) {
        for (const body of resolved.bodies) addCarrier(body);
        for (const set of resolved.sets)
          for (const part of set.parts) addCarrier(part.body);
      }
      const read = reads.statements[number];
      if (read === undefined) return;
      for (const one of read.unknowns) addCarrier(one.body);
      for (const one of read.may) addCarrier(one.body);
      for (const body of read.changes) addCarrier(body);
      for (const body of read.loose) addCarrier(body);
      for (const body of read.masses) addCarrier(body);
      for (const body of read.carried) addCarrier(body);
      for (const end of read.ends) addCarrier(end.body);
    };
    addStatement(holder);

    for (let head: number = 0; head < queue.length; ++head) {
      const body: number = queue[head]!;
      const bodyHolders = holdersByBody.get(body);
      if (bodyHolders !== undefined)
        for (const relations of bodyHolders)
          for (const relation of relations) addStatement(relation);
      if (rollingBodies.has(body)) {
        const bodyReads = reads.bodies[body];
        if (bodyReads !== undefined) {
          for (const st of bodyReads.root)
            if (staging.statements[st]?.statement.type === "relation")
              addStatement(st);
          for (const list of bodyReads.coordinates)
            for (const st of list)
              if (staging.statements[st]?.statement.type === "relation")
                addStatement(st);
        }
      }
      const bodyRuns = runsByBody.get(body);
      if (bodyRuns !== undefined)
        for (const pieces of bodyRuns)
          for (const piece of pieces) addCarrier(piece.body);
    }

    let maxDelay: number = 0;
    let cutEnd = -Infinity;
    for (const st of seenStatements) {
      const resolved = staging.statements[st];
      if (resolved !== undefined) {
        for (const frame of resolved.frames) {
          for (const delay of delaysOfFrame(frame))
            if (delay > maxDelay) maxDelay = delay;
        }
      }
      const read = reads.statements[st];
      if (read !== undefined) {
        for (const kept of read.values) {
          const second: number = schedule.seconds[kept.moment] ?? Infinity;
          if (second > cutEnd) cutEnd = second;
        }
      }
    }
    // In start order the first window whose end reaches a correction
    // is the earliest one a lock could carry it to. For loose runs the
    // last end is enough. Retain holes between disjoint sections.
    times.sort((a, b) => a.start - b.start);
    const ends = times.map(({ end }) => {
      cutEnd = Math.max(cutEnd, end);
      return cutEnd;
    });

    for (const corr of activeCoords) {
      if (needed.has(corr)) continue;
      if (!carriers.has(corr.body)) continue;
      if (corr.interval.start > cutEnd) continue;
      let left = 0;
      let right = ends.length;
      while (left < right) {
        const mid = (left + right) >>> 1;
        if (ends[mid]! < corr.interval.start) left = mid + 1;
        else right = mid;
      }
      const windowStart = times[left]!.start - maxDelay;
      if (corr.interval.end >= windowStart) {
        needed.add(corr);
        continue;
      }
      // Strictly earlier correction (`corr.interval.end < windowStart`): only needed if a lock,
      // loose run, rolling layer, or earlier held section can propagate it forward to `windowStart`.
      const propagates: boolean =
        readLocks().some(
          (lock) =>
            lock.body === corr.body &&
            lock.interval.start >= corr.interval.start &&
            lock.interval.start <= corr.interval.end &&
            lock.interval.end >= windowStart,
        ) ||
        movement.runs.some(
          ({ run }) =>
            run.pieces.some(
              (piece) =>
                piece.body === corr.body &&
                piece.interval.end >= corr.interval.start &&
                piece.interval.start <= cutEnd,
            ),
        ) ||
        rolling.layers.some(
          (layer) =>
            carriers.has(layer.body) &&
            layer.leads.some(
              (lead) =>
                lead.interval.start <= corr.interval.end &&
                corr.interval.start <= lead.interval.end,
            ),
        ) ||
        below.some(
          (piece) =>
            carriers.has(piece.body) &&
            piece.holder >= 0 &&
            piece.interval.start <= corr.interval.end &&
            corr.interval.start <= piece.interval.end,
        );
      if (propagates) needed.add(corr);
    }
  }
  return activeCoords.filter((corr) => needed.has(corr));
}

/** The difference that a span lays on the movement. */
interface IJoined {
  readonly corrections: readonly IMovement.ICorrection[];

  /** Where it leaves the way between nothing and its first or last pose. */
  readonly swings: readonly ISwing[];

  /** What was joined otherwise than it was solved. */
  readonly findings: readonly IPasses.IFinding[];
}

/** A knot at the end of the time keeps its difference. Behind any other one it runs out. */
function endOf(knot: number, end: number): AutoMovieKinematicsPoseJoining.IEnd {
  return knot === end ? { type: "kept" } : { type: "nothing", second: end };
}

/** A join reads only its own base. The pose itself tells where the bearer is. */
function piecesByBody(
  base: readonly IAutoMovieResolvedPieces[],
  wanted: readonly { readonly body: number }[],
): (body: number) => readonly IAutoMovieResolvedPieces[] {
  const parts = new Map<number, IAutoMovieResolvedPieces[]>();
  for (const { body } of wanted) parts.set(body, []);
  if (parts.size > 0) for (const one of base) parts.get(one.body)?.push(one);
  return (body) => parts.get(body)!;
}

function covers(
  outer: IAutoMovieMotionInterval,
  inner: IAutoMovieMotionInterval,
): boolean {
  return outer.start <= inner.start && inner.end <= outer.end;
}

function holdersOf(
  below: readonly IAutoMovieResolvedPieces[],
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): readonly (readonly [IAutoMovieResolvedPart.IUnknown, IAutoMovieMotionInterval, number, IAutoMovieResolvedPieces])[] {
  return below
    .filter((one) => one.body === body && one.interval.start < end && start < one.interval.end)
    .map((one) => [
      { body, root: true, coordinates: new Int32Array(0) },
      { start: Math.max(start, one.interval.start), end: Math.min(end, one.interval.end) },
      one.holder,
      one,
    ]);
}

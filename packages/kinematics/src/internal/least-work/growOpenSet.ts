import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IOpenSet } from "./IOpenSet";
import { meetsTime } from "./meetsTime";
import { prepareWantedPlaces } from "./prepareWantedPlaces";
import { statementInterval } from "./statementInterval";

/**
 * Prepare to add to an open set every statement and coupling that reads something in it, with all
 * that they let move, until nothing joins.
 *
 * A clearance with room throughout this movement need not recruit another
 * limb to correct an unrelated miss. A statement for which a
 * coordinate is only the place of its target does not join, since it follows afterwards. Nor does
 * an addition on a frame before anybody asks a place for that frame.
 *
 * @param graph What connects the unknowns.
 * @param heldBy The relations that carry each root whole.
 * @param separated Explicit clearances proved slack throughout this movement.
 * @returns Grows one set. It takes the numbers of what something decides in the time that is corrected, and
 *   the seconds in which a statement has to count to join.
 */
export function growOpenSet(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "wanted">,
  graph: growOpenSet.IIndex,
  heldBy: ReadonlyMap<number, readonly { readonly relation: number; readonly interval: IAutoMovieMotionInterval }[]>,
  separated?: ReadonlySet<number>,
): (
  placed: IPlaced,
  time: IAutoMovieMotionInterval,
  begin: IOpenSet,
  points?: ReadonlyMap<number, IAutoMovieMotionInterval>,
) => IOpenSet {
  let wantedOf: ReturnType<typeof prepareWantedPlaces> | undefined;
  const asked: Map<number, boolean> = new Map();
  /** An addition on frames asks nothing before somebody asks a place for one of them. */
  const asks = ({ number, frames }: growOpenSet.IStatement): boolean => {
    if (separated?.has(number)) return false;
    if (frames === null) return true;
    let answer: boolean | undefined = asked.get(number);
    if (answer === undefined) {
      wantedOf ??= prepareWantedPlaces(props);
      answer =
        frames.some((target: number): boolean => wantedOf!(number, target) !== null);
      asked.set(number, answer);
    }
    return answer;
  };
  return (placed, time, begin, points) => grow(
    graph,
    heldBy,
    asks,
    placed,
    time,
    begin,
    points,
  );
}

/** The declaration that contributes a freedom can last less than the correction. */
interface IPlaced {
  has(unknown: number, during?: IAutoMovieMotionInterval): boolean;
}

function grow(
  graph: growOpenSet.IIndex,
  heldBy: Parameters<typeof growOpenSet>[2],
  asks: (one: growOpenSet.IStatement) => boolean,
  placed: IPlaced,
  time: IAutoMovieMotionInterval,
  begin: IOpenSet,
  points?: ReadonlyMap<number, IAutoMovieMotionInterval>,
): IOpenSet {
  const unknowns: Set<number> = new Set(begin.unknowns);
  const statements: Set<number> = new Set(begin.statements);
  const unknownQueue: number[] = [...unknowns];
  const statementQueue: number[] = [...statements];
  const visitedTies: Set<number> = new Set();
  const visitedStatements: Set<number> = new Set();
  const visitedCarried = new Map<number, Set<IAutoMovieMotionInterval>>();
  const touching = new Set<number>();
  const boundary = new Map(points);

  const enqueueUnknown = (number: number, during?: IAutoMovieMotionInterval): void => {
    if (placed.has(number, during)) {
      const holders = heldBy.get(number);
      if (!holders) return;
      // One broad fade may span a handover. A wish on the first side
      // reaches only its bearer. At the handover itself both count.
      const extent = during ?? time;
      let visited = visitedCarried.get(number);
      if (!visited) visitedCarried.set(number, visited = new Set());
      if (visited.has(extent)) return;
      visited.add(extent);
      const start = Math.max(extent.start, time.start);
      const end = Math.min(extent.end, time.end);
      for (const { relation, interval } of holders) {
        const overlaps = start === end
          ? interval.start <= start && start <= interval.end
          : interval.start < end && start < interval.end;
        if (!overlaps) continue;
        // A wish at the handover needs the outgoing holder too, even
        // when that holder only touches the correction at its endpoint.
        if (start === end && !meetsTime(interval, time)) {
          if (boundary.has(relation)) continue;
          boundary.set(relation, { start, end });
        } else if (statements.has(relation)) continue;
        statements.add(relation);
        statementQueue.push(relation);
      }
      return;
    }
    if (unknowns.has(number)) return;
    unknowns.add(number);
    unknownQueue.push(number);
  };

  const visit = (slot: number): void => {
    const entry = graph.statements[slot]!;
    if (visitedStatements.has(slot)) {
      const endpoint = boundary.get(entry.number);
      if (endpoint === undefined || !touching.delete(slot) || !asks(entry)) return;
      for (const unknown of entry.may) enqueueUnknown(unknown, endpoint);
      return;
    }
    visitedStatements.add(slot);
    const interval = entry.interval;
    const extent = meetsTime(interval, time) ? interval : boundary.get(entry.number);
    if (extent === undefined) {
      if (interval.start === time.end || interval.end === time.start) touching.add(slot);
      return;
    }
    if (!asks(entry)) return;
    statements.add(entry.number);
    for (const unknown of entry.may) enqueueUnknown(unknown, extent);
  };
  let uCursor: number = 0;
  let sCursor: number = 0;
  while (uCursor < unknownQueue.length || sCursor < statementQueue.length) {
    while (uCursor < unknownQueue.length) {
      const u: number = unknownQueue[uCursor++]!;
      const tieIds: readonly number[] | undefined = graph.tiesByUnknown.get(u);
      if (tieIds !== undefined) {
        for (let i: number = 0; i < tieIds.length; ++i) {
          const tieId: number = tieIds[i]!;
          if (visitedTies.has(tieId)) continue;
          visitedTies.add(tieId);
          const tie: readonly number[] = graph.ties[tieId]!;
          for (let j: number = 0; j < tie.length; ++j) enqueueUnknown(tie[j]!);
        }
      }
      const stIds: readonly number[] | undefined =
        graph.statementsByUnknown.get(u);
      if (stIds !== undefined) {
        for (let i: number = 0; i < stIds.length; ++i) {
          visit(stIds[i]!);
        }
      }
    }
    while (sCursor < statementQueue.length) {
      const number: number = statementQueue[sCursor++]!;
      const stIdx: number | undefined = graph.statementSlot.get(number);
      if (stIdx !== undefined) visit(stIdx);
    }
  }
  return { unknowns, statements };
}

export namespace growOpenSet {
  /** Pre-indexed coupling and temporal statement adjacency, the same for every movement of a staging. */
  export interface IIndex {
    readonly ties: readonly (readonly number[])[];
    readonly tiesByUnknown: ReadonlyMap<number, readonly number[]>;
    readonly statements: readonly IStatement[];
    readonly statementSlot: ReadonlyMap<number, number>;
    readonly statementsByUnknown: ReadonlyMap<number, readonly number[]>;
  }

  /** A statement that lets something move. */
  export interface IStatement {
    /** Its number. */
    readonly number: number;

    /** Seconds in which it holds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Numbers of the unknowns that it lets move. */
    readonly may: Int32Array;

    /** Numbers of the frames that an addition moves, or `null` for every other statement. */
    readonly frames: readonly number[] | null;
  }

  /** Build coupling and statement adjacency once for a staging and its seconds. */
  export function prepare(
    { staging, schedule, reads }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads">,
  ): IIndex {
    const ties: (readonly number[])[] = [];
    const tiesByUnknown: Map<number, number[]> = new Map();
    for (const { by, reads: row } of reads.ties) {
      if (by !== "coupling") continue;
      const tieId: number = ties.length;
      ties.push(Array.from(row));
      for (const u of row) {
        const list = tiesByUnknown.get(u);
        if (list === undefined) tiesByUnknown.set(u, [tieId]);
        else list.push(tieId);
      }
    }
    const statements: IStatement[] = [];
    const statementSlot: Map<number, number> = new Map();
    const statementsByUnknown: Map<number, number[]> = new Map();
    for (let number: number = 0; number < staging.statements.length; ++number) {
      const one = staging.statements[number]!;
      const interval: IAutoMovieMotionInterval | null = statementInterval(
        one,
        schedule,
      );
      if (interval === null) continue;
      const may: Int32Array = reads.statements[number]!.moves;
      if (may.length === 0) continue;
      const { statement } = one;
      const frames: readonly number[] | null = statement.type === "addition"
        ? statement.on.flatMap(
            ({ type }, target: number): readonly number[] => (type === "frame"
              ? [target]
              : []),
          )
        : null;
      if (frames?.length === 0) continue;
      const stIdx: number = statements.length;
      statements.push({ number, interval, may, frames });
      statementSlot.set(number, stIdx);
      for (let i: number = 0; i < may.length; ++i) {
        const u: number = may[i]!;
        let list: number[] | undefined = statementsByUnknown.get(u);
        if (list === undefined) {
          list = [];
          statementsByUnknown.set(u, list);
        }
        list.push(stIdx);
      }
    }
    return {
      ties,
      tiesByUnknown,
      statements,
      statementSlot,
      statementsByUnknown,
    };
  }
}

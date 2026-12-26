import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { IOpenSet } from "./IOpenSet";
import { couplingCoordinates } from "./couplingCoordinates";
import { meetsTime } from "./meetsTime";
import { prepareWantedPlaces } from "./prepareWantedPlaces";
import { statementInterval } from "./statementInterval";

/**
 * Prepare to add to an open set every statement and coupling that reads something in it, with all
 * that they let move, until nothing joins.
 *
 * Only the names and the joints decide it. No miss and no solve is read, so a
 * target that moves a little opens what it opened before. A statement for which a
 * coordinate is only the place of its target does not join, since it follows afterwards. Nor does
 * an addition on a frame before anybody asks a place for that frame.
 *
 * @param graph What connects the unknowns.
 * @param heldBy The relations that carry each root whole.
 * @returns Grows one set. It takes the numbers of what something decides in the time that is corrected, and
 *   the seconds in which a statement has to count to join.
 */
export function growOpenSet(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "wanted">,
  graph: growOpenSet.IIndex,
  heldBy: ReadonlyMap<number, readonly { readonly relation: number; readonly interval: IAutoMovieMotionInterval }[]>,
): (placed: ReadonlySet<number>, time: IAutoMovieMotionInterval, begin: IOpenSet) => IOpenSet {
  let wantedOf: ReturnType<typeof prepareWantedPlaces> | undefined;
  const asked: Map<number, boolean> = new Map();
  /** An addition on frames asks nothing before somebody asks a place for one of them. */
  const asks = ({ number, frames }: growOpenSet.IStatement): boolean => {
    if (frames === null) return true;
    let answer: boolean | undefined = asked.get(number);
    if (answer === undefined) {
      wantedOf ??= prepareWantedPlaces(props);
      answer = frames.some((target: number): boolean => wantedOf!(number, target) !== null);
      asked.set(number, answer);
    }
    return answer;
  };
  return (placed, time, begin) => grow(graph, heldBy, asks, placed, time, begin);
}

function grow(
  graph: growOpenSet.IIndex,
  heldBy: Parameters<typeof growOpenSet>[2],
  asks: (one: growOpenSet.IStatement) => boolean,
  placed: ReadonlySet<number>,
  time: IAutoMovieMotionInterval,
  begin: IOpenSet,
): IOpenSet {
  const unknowns: Set<number> = new Set(begin.unknowns);
  const statements: Set<number> = new Set(begin.statements);
  const unknownQueue: number[] = [...unknowns];
  const statementQueue: number[] = [...statements];
  const visitedTies: Set<number> = new Set();
  const visitedStatements: Set<number> = new Set();
  const visitedCarried: Set<number> = new Set();

  const enqueueUnknown = (number: number): void => {
    if (placed.has(number)) {
      if (!visitedCarried.has(number)) {
        visitedCarried.add(number);
        const holders = heldBy.get(number);
        if (holders !== undefined) {
          for (let i: number = 0; i < holders.length; ++i) {
            const { relation, interval } = holders[i]!;
            const overlaps: boolean =
              time.start === time.end
                ? interval.start <= time.start && time.end <= interval.end
                : interval.start < time.end && time.start < interval.end;
            if (!overlaps || statements.has(relation)) continue;
            statements.add(relation);
            statementQueue.push(relation);
          }
        }
      }
      return;
    }
    if (unknowns.has(number)) return;
    unknowns.add(number);
    unknownQueue.push(number);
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
          for (let j: number = 0; j < tie.length; ++j)
            enqueueUnknown(tie[j]!);
        }
      }
      const stIds: readonly number[] | undefined =
        graph.statementsByUnknown.get(u);
      if (stIds !== undefined) {
        for (let i: number = 0; i < stIds.length; ++i) {
          const stIdx: number = stIds[i]!;
          if (visitedStatements.has(stIdx)) continue;
          const entry = graph.statements[stIdx]!;
          if (!meetsTime(entry.interval, time) || !asks(entry)) continue;
          visitedStatements.add(stIdx);
          statements.add(entry.number);
          for (let j: number = 0; j < entry.may.length; ++j)
            enqueueUnknown(entry.may[j]!);
        }
      }
    }
    while (sCursor < statementQueue.length) {
      const number: number = statementQueue[sCursor++]!;
      const stIdx: number | undefined = graph.statementSlot.get(number);
      if (stIdx === undefined || visitedStatements.has(stIdx)) continue;
      const entry = graph.statements[stIdx]!;
      if (!meetsTime(entry.interval, time) || !asks(entry)) continue;
      visitedStatements.add(stIdx);
      for (let j: number = 0; j < entry.may.length; ++j)
        enqueueUnknown(entry.may[j]!);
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
    readonly may: readonly number[];

    /** Numbers of the frames that an addition moves, or `null` for every other statement. */
    readonly frames: readonly number[] | null;
  }

  /** Build coupling and statement adjacency once for a staging and its seconds. */
  export function prepare(
    { staging, schedule, reads }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads">,
    roots: Int32Array,
  ): IIndex {
    const ties: (readonly number[])[] = [];
    const tiesByUnknown: Map<number, number[]> = new Map();
    for (let body: number = 0; body < staging.bodies.length; ++body) {
      const { rig } = staging.bodies[body]!;
      for (const coupling of rig.couplings) {
        const tie: number[] = couplingCoordinates(rig, coupling).map(
          (one: number): number => roots[body]! + 1 + one,
        );
        const tieId: number = ties.length;
        ties.push(tie);
        for (let i: number = 0; i < tie.length; ++i) {
          const u: number = tie[i]!;
          let list: number[] | undefined = tiesByUnknown.get(u);
          if (list === undefined) {
            list = [];
            tiesByUnknown.set(u, list);
          }
          list.push(tieId);
        }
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
      const may: readonly number[] = reads.statements[number]!.may.flatMap(
        (unknown) => unknownNumbers(roots, unknown),
      );
      if (may.length === 0) continue;
      const { statement } = one;
      const frames: readonly number[] | null = statement.type === "addition"
        ? statement.on.flatMap(({ type }, target: number): readonly number[] => (type === "frame" ? [target] : []))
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

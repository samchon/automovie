import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { IOpenSet } from "./IOpenSet";
import { couplingCoordinates } from "./couplingCoordinates";
import { meetsTime } from "./meetsTime";
import { statementInterval } from "./statementInterval";
import { wantedPlace } from "./wantedPlace";

/**
 * Add to an open set every statement and coupling that reads something in it, with all
 * that they let move, until nothing joins.
 *
 * Only the names and the joints decide it. No miss, no price and no solve is read, so a
 * target that moves a little opens what it opened before. A statement for which a
 * coordinate is only the place of its target does not join, since it follows afterwards. Nor does
 * an addition on a frame before anybody asks a place for that frame.
 *
 * @param roots Number of the root of each body.
 * @param placed Numbers of what something decides in the time that is corrected.
 * @param time Seconds in which a statement has to count to join.
 */
export function growOpenSet(
  props: AutoMovieKinematicsBaseChecking.IProps,
  roots: Int32Array,
  placed: ReadonlySet<number>,
  time: IAutoMovieMotionInterval,
  begin: IOpenSet,
  index?: growOpenSet.IIndex,
  heldBy?: ReadonlyMap<number, readonly { readonly relation: number; readonly interval: IAutoMovieMotionInterval }[]>,
): IOpenSet {
  const graph: growOpenSet.IIndex = index ?? growOpenSet.prepare(props, roots);
  const unknowns: Set<number> = new Set(begin.unknowns);
  const statements: Set<number> = new Set(begin.statements);
  const unknownQueue: number[] = [...unknowns];
  const statementQueue: number[] = [...statements];
  const visitedTies: Set<number> = new Set();
  const visitedStatements: Set<number> = new Set();
  const visitedCarried: Set<number> = new Set();

  const enqueueUnknown = (number: number): void => {
    if (placed.has(number)) {
      if (heldBy !== undefined && !visitedCarried.has(number)) {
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
          if (!meetsTime(entry.interval, time)) continue;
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
      if (!meetsTime(entry.interval, time)) continue;
      visitedStatements.add(stIdx);
      for (let j: number = 0; j < entry.may.length; ++j)
        enqueueUnknown(entry.may[j]!);
    }
  }
  return { unknowns, statements };
}

export namespace growOpenSet {
  /** Pre-indexed coupling and temporal statement adjacency reused across spans of one check. */
  export interface IIndex {
    readonly ties: readonly (readonly number[])[];
    readonly tiesByUnknown: ReadonlyMap<number, readonly number[]>;
    readonly statements: readonly {
      readonly number: number;
      readonly interval: IAutoMovieMotionInterval;
      readonly may: readonly number[];
    }[];
    readonly statementSlot: ReadonlyMap<number, number>;
    readonly statementsByUnknown: ReadonlyMap<number, readonly number[]>;
  }

  /** Build coupling and statement adjacency once for a check. */
  export function prepare(
    props: AutoMovieKinematicsBaseChecking.IProps,
    roots: Int32Array,
  ): IIndex {
    const { staging, schedule, reads } = props;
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
    const statements: {
      readonly number: number;
      readonly interval: IAutoMovieMotionInterval;
      readonly may: readonly number[];
    }[] = [];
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
      const asks: boolean =
        statement.type !== "addition" ||
        statement.on.some(
          ({ type }, target: number): boolean =>
            type === "frame" && wantedPlace(props, number, target) !== null,
        );
      if (!asks) continue;
      const stIdx: number = statements.length;
      statements.push({ number, interval, may });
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

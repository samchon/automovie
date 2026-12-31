import type { IAutoMovieModelUnknown } from "@automovie/interface";

import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import type { ReadRows } from "./ReadRows";
import { leastRows } from "./leastRows";
import { rootsOf } from "./rootsOf";
import { rowSpace } from "./rowSpace";
import { slopesOf } from "./slopesOf";

/**
 * Find the values that hold every equation.
 *
 * Equations that share no unknown measure are solved apart. One measure under one row is
 * found by a change of sign over its whole range, so that every value is known and the
 * nearest to the start is taken. The others are found together by damped least squares.
 * Where rows contradict one another, those that came first are held, and what the others
 * miss is left to the caller to tell.
 *
 * @param equations How many equations there are.
 * @param read Reads one equation at the values given.
 * @param isolate Closed or isolated solutions in physical units for a recognized block.
 */
export function solveUnknowns(
  unknowns: readonly Unknown[], equations: number,
  read: (equation: number, values: ReadonlyMap<string, number>) => IReading,
  isolate?: (
    members: readonly Unknown[],
    rows: readonly number[],
  ) => readonly (readonly number[])[] | undefined,
): {
  readonly values: ReadonlyMap<string, number>;
  /** Measures that the equations leave open. */
  readonly open: readonly string[];
  /** Other values of a measure that hold as well. */
  readonly others: readonly { readonly id: string; readonly values: readonly number[] }[];
} {
  const unknownIds: readonly string[] = unknowns.map(({ id }) => id);
  const values: Map<string, number> = new Map(
    unknowns.map(({ start }, idx) => [unknownIds[idx]!, start]),
  );
  const open: string[] = [];
  const others: { id: string; values: readonly number[] }[] = [];
  for (const { members, memberIds, rows } of groups()) {
    const roots = rows.length ? isolate?.(members, rows) : undefined;
    if (roots?.length) {
      for (const [k, id] of memberIds.entries()) {
        const selected: number = roots[0]![k]!;
        values.set(id, selected);
        const rest = new Set<number>();
        for (const row of roots) if (row[k] !== selected) rest.add(row[k]!);
        if (rest.size) others.push({ id, values: [...rest] });
      }
      continue;
    }
    const at: readonly number[] = solve(members, memberIds, rows);
    for (let k: number = 0; k < members.length; ++k)
      values.set(memberIds[k]!, valueOf(members[k]!, at[k]!));
  }
  return { values, open, others };

  /** Unknown measures that an equation ties, directly or through others, with those equations. */
  function groups(): readonly {
    members: readonly Unknown[];
    memberIds: readonly string[];
    rows: readonly number[];
  }[] {
    const unknownIndexById: Map<string, number> = new Map();
    for (let u: number = 0; u < unknowns.length; ++u)
      unknownIndexById.set(unknownIds[u]!, u);
    const eqsOfUnknown: number[][] = Array.from(
      { length: unknowns.length },
      () => [],
    );
    const unknownsOfEq: number[][] = new Array(equations);
    for (let i: number = 0; i < equations; ++i) {
      const ids: ReadonlySet<string> = read(i, values).reads;
      const linked: number[] = [];
      for (const id of ids) {
        const u: number | undefined = unknownIndexById.get(id);
        if (u !== undefined) {
          eqsOfUnknown[u]!.push(i);
          linked.push(u);
        }
      }
      unknownsOfEq[i] = linked;
    }
    const visitedUnknown: Uint8Array = new Uint8Array(unknowns.length);
    const visitedEq: Uint8Array = new Uint8Array(equations);
    const result: {
      members: Unknown[];
      memberIds: string[];
      rows: number[];
    }[] = [];
    for (let startU: number = 0; startU < unknowns.length; ++startU) {
      if (visitedUnknown[startU]) continue;
      visitedUnknown[startU] = 1;
      const queue: number[] = [startU];
      const members: Unknown[] = [unknowns[startU]!];
      const memberIds: string[] = [unknownIds[startU]!];
      const rows: number[] = [];
      for (let head: number = 0; head < queue.length; ++head) {
        const u: number = queue[head]!;
        for (const eq of eqsOfUnknown[u]!) {
          if (visitedEq[eq]) continue;
          visitedEq[eq] = 1;
          rows.push(eq);
          for (const other of unknownsOfEq[eq]!) {
            if (visitedUnknown[other]) continue;
            visitedUnknown[other] = 1;
            queue.push(other);
            members.push(unknowns[other]!);
            memberIds.push(unknownIds[other]!);
          }
        }
      }
      rows.sort((a, b) => a - b);
      result.push({ members, memberIds, rows });
    }
    return result;
  }

  function solve(
    members: readonly Unknown[],
    memberIds: readonly string[],
    equationsOf: readonly number[],
  ): readonly number[] {
    const start: readonly number[] = members.map(({ min, max, start: value }) =>
      max > min ? (value - min) / (max - min) : 0,
    );
    if (!equationsOf.length) {
      open.push(...memberIds);
      return start;
    }
    const trial: Map<string, number> = new Map(values);
    // A difference changes only the equations that read its coordinate.
    // Keep a snapshot of each equation's last inputs, including the inputs
    // that chose its branch. A new reading supplies a new dependency list.
    const partial = members.length > 1 && equationsOf.length > 1
      ? new Map<number, { inputs: readonly (readonly [string, number | undefined])[]; rows: readonly number[] }>()
      : undefined;
    let lastAt: readonly number[] | undefined;
    let lastRows: readonly number[] | null = null;
    const rowsAt: ReadRows = (at) => {
      if (
        lastAt !== undefined &&
        lastAt.length === at.length &&
        lastAt.every((v, k) => Object.is(v, at[k]))
      )
        return lastRows;
      for (let k: number = 0; k < members.length; ++k)
        trial.set(memberIds[k]!, valueOf(members[k]!, at[k]!));
      const rows: number[] = [];
      for (const i of equationsOf) {
        const prior = partial?.get(i);
        let found: readonly number[] | null;
        if (prior && prior.inputs.every(([id, value]) => Object.is(trial.get(id), value))) {
          found = prior.rows;
        } else {
          const reading = read(i, trial);
          found = reading.rows;
          if (partial && found)
            partial.set(i, {
              inputs: Array.from(reading.reads, (id) => [id, trial.get(id)] as const),
              rows: found.slice(),
            });
        }
        if (!found) {
          lastAt = at.slice();
          lastRows = null;
          return null;
        }
        for (let r: number = 0; r < found.length; ++r) rows.push(found[r]!);
      }
      lastAt = at.slice();
      lastRows = rows;
      return rows;
    };
    const own: readonly number[] | null = members.length === 1
      ? rowsAt(start)
      : null;
    if (own?.length === 1) {
      const [nearest, ...rest] = rootsOf(
        (at) => rowsAt([at])?.[0] ?? null,
        start[0]!,
        own[0]!,
        PLACEMENT_ACCURACY * 1e-4,
      );
      if (nearest !== undefined) {
        if (rest.length) {
          const [slopes] = slopesOf(rowsAt, [nearest], [0]);
          if (!slopes![0]) open.push(memberIds[0]!);
          else others.push({ id: memberIds[0]!, values: rest.map((at) => valueOf(members[0]!, at)) });
        }
        return [nearest];
      }
    }
    const rowTolerance: number = PLACEMENT_ACCURACY * 0.25;
    let answerRows: readonly number[] | undefined;
    let answerSlopes: number[][] | undefined;
    let at: readonly number[] = leastRows(rowsAt, start, rowTolerance, (finalRows, finalSlopes) => {
      answerRows = finalRows;
      answerSlopes = finalSlopes;
    });
    let rows = answerRows ?? rowsAt(at);
    if (!rows) return at;
    let space: ReturnType<typeof rowSpace> = rowSpace(
      answerSlopes ?? slopesOf(rowsAt, at, rows),
    );
    if (rows.some(missing) && space.kept.length < rows.length) {
      const { kept } = space;
      const first = leastRows(
        (trialAt) => {
          const all = rowsAt(trialAt);
          return all && kept.map((i) => all[i]!);
        },
        at,
        rowTolerance,
      );
      const found = rowsAt(first);
      if (found && !kept.some((i) => missing(found[i]!))) {
        at = first;
        rows = found;
        space = rowSpace(slopesOf(rowsAt, at, rows));
      }
    }
    for (let k: number = 0; k < members.length; ++k)
      if (!space.decides(k)) open.push(memberIds[k]!);
    return at;
  }
}

type Unknown = Required<IAutoMovieModelUnknown>;

/** What one equation misses at some values, and the unknown measures it read. */
interface IReading {
  readonly rows: readonly number[] | null;
  readonly reads: ReadonlySet<string>;
}

function missing(row: number): boolean {
  return Math.abs(row) > PLACEMENT_ACCURACY;
}

function valueOf({ min, max }: Unknown, at: number): number {
  return at === 1 ? max : min + at * (max - min);
}

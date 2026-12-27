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
 */
export function solveUnknowns(
  unknowns: readonly Unknown[], equations: number,
  read: (equation: number, values: ReadonlyMap<string, number>) => IReading,
): {
  readonly values: ReadonlyMap<string, number>;
  /** Measures that the equations leave open. */
  readonly open: readonly string[];
  /** Other values of a measure that hold as well. */
  readonly others: readonly { readonly id: string; readonly values: readonly number[] }[];
} {
  const values: Map<string, number> = new Map(
    unknowns.map(({ id, start }) => [id, start]),
  );
  const open: string[] = [];
  const others: { id: string; values: readonly number[] }[] = [];
  for (const { members, rows } of groups()) {
    const at: readonly number[] = solve(members, rows);
    for (const [k, unknown] of members.entries())
      values.set(unknown.id, valueOf(unknown, at[k]!));
  }
  return { values, open, others };

  /** Unknown measures that an equation ties, directly or through others, with those equations. */
  function groups(): readonly { members: readonly Unknown[]; rows: readonly number[] }[] {
    const reads: ReadonlySet<string>[] = Array.from(
      { length: equations },
      (_, i) => read(i, values).reads,
    );
    const left: Set<Unknown> = new Set(unknowns);
    const result: { members: Unknown[]; rows: number[] }[] = [];
    for (const first of unknowns) {
      if (!left.delete(first)) continue;
      const members: Unknown[] = [first];
      const rows: Set<number> = new Set();
      // The list grows while it is read, until no equation ties another measure to it.
      for (const { id } of members)
        for (const [i, ids] of reads.entries()) {
          if (!ids.has(id) || rows.has(i)) continue;
          rows.add(i);
          for (const other of [...left])
            if (ids.has(other.id)) {
              left.delete(other);
              members.push(other);
            }
        }
      result.push({ members, rows: [...rows].sort((a, b) => a - b) });
    }
    return result;
  }

  function solve(
    members: readonly Unknown[],
    equationsOf: readonly number[],
  ): readonly number[] {
    const start: readonly number[] = members.map(({ min, max, start: value }) =>
      max > min ? (value - min) / (max - min) : 0,
    );
    if (!equationsOf.length) {
      open.push(...members.map(({ id }) => id));
      return start;
    }
    const rowsAt: ReadRows = (at) => {
      const trial: Map<string, number> = new Map(values);
      for (const [k, unknown] of members.entries())
        trial.set(unknown.id, valueOf(unknown, at[k]!));
      const rows: number[] = [];
      for (const i of equationsOf) {
        const found = read(i, trial).rows;
        if (!found) return null;
        rows.push(...found);
      }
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
      );
      if (nearest !== undefined) {
        if (rest.length) {
          const [slopes] = slopesOf(rowsAt, [nearest], [0]);
          if (!slopes![0]) open.push(members[0]!.id);
          else others.push({ id: members[0]!.id, values: rest.map((at) => valueOf(members[0]!, at)) });
        }
        return [nearest];
      }
    }
    const rowTolerance: number = PLACEMENT_ACCURACY * 1e-6;
    let at: readonly number[] = leastRows(rowsAt, start, rowTolerance);
    let rows = rowsAt(at);
    if (!rows) return at;
    let space: ReturnType<typeof rowSpace> = rowSpace(
      slopesOf(rowsAt, at, rows),
    );
    if (rows.some(missing) && space.kept.length < rows.length) {
      const { kept } = space;
      const first = leastRows(
        (trial) => {
          const all = rowsAt(trial);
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
    for (const [k, { id }] of members.entries())
      if (!space.decides(k)) open.push(id);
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

import type { IJointLaw } from "../articulated-rig/IJointLaw";
import type { IFittedRows } from "./IFittedRows";

/**
 * Fit the rows of a transmission to the ranges that its two joints state.
 *
 * Where the rows end before the leader does, the follower stands at its last place. Where
 * they drive the follower past a stop, it stands at the stop.
 *
 * @param table The rows, the leader's places rising.
 * @param leader The least and greatest place of the leader, or `null` where it states none.
 * @param follower The same of the follower.
 * @returns The rows, and the joints whose stated range differs from what the rows span.
 */
export function fitRows(
  table: readonly IPoint[],
  leader: IRange | null,
  follower: IRange | null,
): IFittedRows {
  const faults: ("leader" | "follower")[] = [];
  let rows: readonly IPoint[] = table;
  if (
    leader &&
    (rows[0]!.leader !== leader[0] ||
    rows.at(-1)!.leader !== leader[1])
  ) {
    faults.push("leader");
    const [low, high] = leader;
    const lowIndex: number = lowerBound(table, low);
    const highIndex: number = lowerBound(table, high);
    const first: IPoint = sampleAt(table, low, lowIndex);
    const last: IPoint = sampleAt(table, high, highIndex);
    const interiorStart: number =
      lowIndex < table.length && table[lowIndex]!.leader === low
        ? lowIndex + 1
        : lowIndex;
    const clipped: IPoint[] = [first];
    for (let i: number = interiorStart; i < highIndex; ++i)
      clipped.push(table[i]!);
    clipped.push(last);
    rows = clipped;
  }
  if (follower) {
    const [fMin, fMax] = follower;
    let outOfRange: boolean = false;
    for (let i: number = 0; i < rows.length; ++i) {
      const f: number = rows[i]!.follower;
      if (f < fMin || f > fMax) {
        outOfRange = true;
        break;
      }
    }
    if (outOfRange) {
      faults.push("follower");
      const out: IPoint[] = [];
      for (let i: number = 0; i < rows.length; ++i) {
        const row: IPoint = rows[i]!;
        const held: IPoint = {
          leader: row.leader,
          follower: Math.max(fMin, Math.min(fMax, row.follower)),
        };
        if (i > 0) {
          const last: IPoint = rows[i - 1]!;
          const df: number = row.follower - last.follower;
          const dl: number = row.leader - last.leader;
          const crossMin: boolean =
            (last.follower - fMin) * (row.follower - fMin) < 0;
          const crossMax: boolean =
            fMax > fMin && (last.follower - fMax) * (row.follower - fMax) < 0;
          if (crossMin && crossMax) {
            const firstStop: number = df > 0 ? fMin : fMax;
            const secondStop: number = df > 0 ? fMax : fMin;
            const at1: number =
              last.leader + dl * ((firstStop - last.follower) / df);
            const at2: number =
              last.leader + dl * ((secondStop - last.follower) / df);
            if (at1 > last.leader && at1 < row.leader)
              out.push({ leader: at1, follower: firstStop });
            if (at2 > last.leader && at2 < row.leader && at2 !== at1)
              out.push({ leader: at2, follower: secondStop });
          } else if (crossMin) {
            const at: number =
              last.leader + dl * ((fMin - last.follower) / df);
            if (at > last.leader && at < row.leader)
              out.push({ leader: at, follower: fMin });
          } else if (crossMax) {
            const at: number =
              last.leader + dl * ((fMax - last.follower) / df);
            if (at > last.leader && at < row.leader)
              out.push({ leader: at, follower: fMax });
          }
        }
        out.push(held);
      }
      rows = out;
    }
  }
  return { rows, faults };
}

function lowerBound(table: readonly IPoint[], at: number): number {
  let lo: number = 0;
  let hi: number = table.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >>> 1;
    if (table[mid]!.leader < at) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function sampleAt(
  table: readonly IPoint[],
  at: number,
  next: number,
): IPoint {
  if (next === 0) return { leader: at, follower: table[0]!.follower };
  if (next >= table.length)
    return { leader: at, follower: table.at(-1)!.follower };
  const b: IPoint = table[next]!;
  if (b.leader === at) return { leader: at, follower: b.follower };
  const a: IPoint = table[next - 1]!;
  return {
    leader: at,
    follower:
      a.follower +
      (b.follower - a.follower) * ((at - a.leader) / (b.leader - a.leader)),
  };
}

type IPoint = IJointLaw.IRow;

type IRange = readonly [least: number, greatest: number];

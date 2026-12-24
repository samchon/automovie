import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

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
export function fitRows(table: IPoint[], leader: IRange | null, follower: IRange | null): IFittedRows {
  const faults: ("leader" | "follower")[] = [];
  let rows: IPoint[] = table;
  if (leader && (rows[0]!.leader !== leader[0] || rows.at(-1)!.leader !== leader[1])) {
    faults.push("leader");
    const [low, high] = leader;
    const read = (at: number): IPoint => {
      const next: number = table.findIndex((row) => row.leader >= at);
      if (next <= 0) return { leader: at, follower: table.at(next)!.follower };
      const [a, b] = [table[next - 1]!, table[next]!];
      return { leader: at, follower: a.follower + (b.follower - a.follower) * ((at - a.leader) / (b.leader - a.leader)) };
    };
    rows = [read(low), ...table.filter((row) => row.leader > low && row.leader < high), read(high)];
  }
  if (follower && rows.some((row) => row.follower < follower[0] || row.follower > follower[1])) {
    faults.push("follower");
    rows = rows.flatMap((row, i): IPoint[] => {
      const last: IPoint | undefined = rows[i - 1];
      const held: IPoint = { leader: row.leader, follower: Math.max(follower[0], Math.min(follower[1], row.follower)) };
      if (!last) return [held];
      const met: IPoint[] = follower.filter((stop) => (last.follower - stop) * (row.follower - stop) < 0).map((stop) => ({
        leader: last.leader + (row.leader - last.leader) * ((stop - last.follower) / (row.follower - last.follower)), follower: stop,
      })).filter((at) => at.leader > last.leader && at.leader < row.leader);
      return [...met.sort((a, b) => a.leader - b.leader), held];
    });
  }
  return { rows, faults };
}

/** The rows that two joints can follow. */
export interface IFittedRows {
  readonly rows: IPoint[];

  /** The leader where the rows end elsewhere than its range, and the follower where they go past its stops. */
  readonly faults: readonly ("leader" | "follower")[];
}

type IPoint = IAutoMovieAffordanceCoupling.IPoint;

type IRange = readonly [least: number, greatest: number];

import type {
  IAutoMovieQuantity,
  IAutoMovieResolvedPhase,
  IAutoMovieStagingHeld,
} from "@automovie/interface";

interface IRow {
  readonly index: number;
  readonly second: number;
  readonly held: IAutoMovieStagingHeld;
}

/** Keep the first declaration for a distance tie and the first matching proof at its exact second. */
export function prepareHeld(
  phases: readonly IAutoMovieResolvedPhase[],
  held: readonly IAutoMovieStagingHeld[],
): (second: number, part: string | null, remains: IAutoMovieQuantity) => {
  readonly proof?: IAutoMovieStagingHeld;
  readonly found?: IAutoMovieStagingHeld;
} {
  const groups = new Map<IAutoMovieStagingHeld["part"], IRow[]>();
  const proofs = new Map<number, IAutoMovieStagingHeld[]>();
  held.forEach((one, index) => {
    const { part, second } = one;
    const row = { index, second, held: one };
    const group = groups.get(part);
    if (group) group.push(row);
    else groups.set(part, [row]);
    if (one.type === "impossible" && one.reason !== null) {
      const list = proofs.get(second);
      if (list) list.push(one);
      else proofs.set(second, [one]);
    }
  });
  for (const [part, rows] of groups) {
    rows.sort((a, b) => a.second - b.second);
    groups.set(part, rows.filter((one, index) => one.second !== rows[index - 1]?.second));
  }
  return (second, part, remains) => {
    const proof = proofs.get(second)?.find((one) =>
      one.part === part && one.remains?.unit === remains.unit &&
      one.remains.value > 0 && one.remains.value <= remains.value);
    if (proof) return { proof, found: proof };
    if (!groups.size) return {};
    // Consecutive phases share both ends, including every phase at a common cut.
    const first = lowerBound(phases, second, (one) => one.interval.end);
    const start = phases[first]?.interval.start;
    if (start === undefined || start > second) return {};
    let end = phases[first]!.interval.end;
    for (let i = first + 1; i < phases.length && phases[i]!.interval.start <= second; ++i)
      end = phases[i]!.interval.end;
    let best: IRow | undefined;
    for (const key of [part, undefined]) {
      const rows = groups.get(key);
      if (!rows) continue;
      const after = lowerBound(rows, second, (row) => row.second);
      for (const row of [rows[after - 1], rows[after]]) {
        if (!row || row.second < start || row.second > end) continue;
        const difference: number = best
          ? Math.abs(row.second - second) - Math.abs(best.second - second)
          : -1;
        if (!best || difference < 0 || (difference === 0 && row.index < best.index)) best = row;
      }
    }
    return best ? { found: best.held } : {};
  };
}

/** First row at or after a second in a time-ordered list. */
function lowerBound<T>(rows: readonly T[], second: number, at: (row: T) => number): number {
  let low: number = 0;
  let high: number = rows.length;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    if (at(rows[mid]!) < second) low = mid + 1;
    else high = mid;
  }
  return low;
}

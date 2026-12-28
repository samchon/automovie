import type { IAutoMovieModelBend } from "@automovie/interface";

/** Read how much a part bends at a share of its length, 1 at most. Without rows it bends evenly. */
export function bendShare(
  rows: IAutoMovieModelBend["form"],
): (at: number) => number {
  if (!rows) return () => 1;
  let most: number = 0;
  for (let i: number = 0; i < rows.length; ++i) {
    const row: IAutoMovieModelBend.IRow = rows[i]!;
    if (row.at < 0 || row.at > 1 || (i > 0 && row.at <= rows[i - 1]!.at))
      throw new RangeError("The form of a bend needs rising shares of its length and one that bends");
    const abs: number = Math.abs(row.bend);
    if (abs > most) most = abs;
  }
  if (most === 0)
    throw new RangeError("The form of a bend needs rising shares of its length and one that bends");
  return (at: number): number => {
    let lo: number = 0;
    let hi: number = rows.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (rows[mid]!.at < at) lo = mid + 1;
      else hi = mid;
    }
    if (lo >= rows.length) return rows[rows.length - 1]!.bend / most;
    const b: IAutoMovieModelBend.IRow = rows[lo]!;
    if (lo === 0) return b.bend / most;
    const a: IAutoMovieModelBend.IRow = rows[lo - 1]!;
    return (a.bend + (b.bend - a.bend) * (at - a.at) / (b.at - a.at)) / most;
  };
}

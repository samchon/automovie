import type { IAutoMovieModelBend } from "@automovie/interface";

/** Read how much a part bends at a share of its length, 1 at most. Without rows it bends evenly. */
export function bendShare(
  rows: IAutoMovieModelBend["form"],
): (at: number) => number {
  if (!rows) return () => 1;
  const most: number = Math.max(0, ...rows.map(({ bend }) => Math.abs(bend)));
  if (most === 0 ||
    rows.some(({ at }, i) => at < 0 || at > 1 || (i > 0 && at <= rows[i - 1]!.at)))
    throw new RangeError("The form of a bend needs rising shares of its length and one that bends");
  return (at: number): number => {
    const next: number = rows.findIndex((row) => row.at >= at);
    if (next < 0) return rows.at(-1)!.bend / most;
    const b: IAutoMovieModelBend.IRow = rows[next]!;
    if (next === 0) return b.bend / most;
    const a: IAutoMovieModelBend.IRow = rows[next - 1]!;
    return (a.bend + (b.bend - a.bend) * (at - a.at) / (b.at - a.at)) / most;
  };
}

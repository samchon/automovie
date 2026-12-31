import type { AutoMovieCompilerSide, IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Visit intervals in time order, left before right at each cut. A point
 * appears only on its right. Keep declaration order for sums and first goals.
 */
export function activeShifts(
  spans: readonly IAutoMovieMotionInterval[],
): (second: number, side: AutoMovieCompilerSide) => readonly number[] {
  const changes = spans.flatMap(({ start, end }, index) => [
    { at: start, index, enter: true, after: false },
    { at: end, index, enter: false, after: start === end },
  ]).sort((a, b) => a.at - b.at || Number(a.after) - Number(b.after));
  const active = new Set<number>();
  let next = 0;
  let rows: readonly number[] = [];
  return (second, side) => {
    const first = next;
    while (next < changes.length) {
      const { at, index, enter, after } = changes[next]!;
      if (at > second || (at === second && (side === "left" || after))) break;
      if (enter) active.add(index);
      else active.delete(index);
      ++next;
    }
    if (first !== next) rows = [...active].sort((a, b) => a - b);
    return rows;
  };
}

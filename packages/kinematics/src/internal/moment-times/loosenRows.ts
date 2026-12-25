import type { IGivenBound } from "./IGivenBound";
import type { IMomentRow } from "./IMomentRow";

/**
 * Rows without the bounds that a plan leaves out.
 *
 * Each such bound becomes a wish that is met before all others. So the times miss it by no more
 * than what excludes it asks for.
 */
export function loosenRows(
  rows: readonly IMomentRow[],
  given: readonly IGivenBound[],
  tolerance: number,
): readonly IMomentRow[] {
  const sides: Map<number, IGivenBound["side"][]> = new Map();
  for (const { duration, side } of given)
    sides.set(duration, [...(sides.get(duration) ?? []), side]);
  return rows.flatMap((row: IMomentRow): readonly IMomentRow[] => {
    const left: readonly IGivenBound["side"][] | undefined = sides.get(
      row.duration,
    );
    if (left === undefined) return [row];
    const isLeft = (side: "least" | "most"): boolean => left.includes(side) || left.includes(null);
    const wish: number = isLeft("least") && row.least > -Infinity
      ? row.least
      : row.most;
    return [
      {
        ...row,
        least: isLeft("least") ? -Infinity : row.least,
        most: isLeft("most") ? Infinity : row.most,
      },
      {
        ...row,
        least: -Infinity,
        most: Infinity,
        layer: -1,
        wish,
        target: wish,
        weight: Math.max(Math.abs(wish), tolerance),
      },
    ];
  });
}

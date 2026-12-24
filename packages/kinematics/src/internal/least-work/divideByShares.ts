/**
 * Divide a value among coordinates by shares.
 *
 * Where one meets its range, the others take up the rest in proportion. What the ranges
 * cannot take goes beyond them by the shares, and whoever checks the ranges finds it.
 */
export function divideByShares(
  parts: readonly ISharedPart[],
  value: number,
): number[] {
  const values: number[] = parts.map((): number => 0);
  const open: Set<number> = new Set(parts.keys());
  let left: number = value;
  while (open.size > 0) {
    const whole: number = [...open].reduce(
      (sum: number, part: number): number => sum + parts[part]!.share,
      0,
    );
    if (whole === 0) break;
    const full: number[] = [...open].filter((part: number): boolean => {
      const { share, least, most }: ISharedPart = parts[part]!;
      const own: number = (left * share) / whole;
      return share > 0 && (own < least || own > most);
    });
    if (full.length === 0) {
      for (const part of open)
        values[part] =
        (left *
        parts[part]!.share) / whole;
      return values;
    }
    const all: number = left;
    for (const part of full) {
      const { share, least, most }: ISharedPart = parts[part]!;
      values[part] = (all * share) / whole < least ? least : most;
      left -= values[part]!;
      open.delete(part);
    }
  }
  return values.map(
    (one: number, part: number): number => one + left * parts[part]!.share,
  );
}

/** One coordinate that takes a part of a turn or length. */
interface ISharedPart {
  /** Its part of the whole. */
  readonly share: number;

  /** Its range. */
  readonly least: number;
  readonly most: number;
}

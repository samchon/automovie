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
  const values: number[] = parts.map(() => 0);
  const open = new Set(parts.keys());
  let left: number = value;
  while (open.size) {
    let whole: number = 0;
    for (const index of open) whole += parts[index]!.share;
    const lower: number[] = [];
    const upper: number[] = [];
    let sum: number = 0;
    for (const index of open) {
      const part = parts[index]!;
      // A zero share takes no part until every weighted joint reaches a limit.
      const share = whole === 0
        ? left / open.size
        : left * parts[index]!.share / whole;
      if (share < part.least) lower.push(index);
      if (share > part.most) upper.push(index);
      values[index] = Math.min(part.most, Math.max(part.least, share));
      sum += values[index]!;
    }
    // Clipping may push opposite ways. Fix only the side that cannot reopen
    // when the free shares move to make up the difference.
    if (sum === left || (!lower.length && !upper.length)) return values;
    const fixed = !upper.length || (lower.length && sum > left) ? lower : upper;
    let taken: number = 0;
    for (const index of fixed) {
      taken += values[index]!;
      open.delete(index);
    }
    left -= taken;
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

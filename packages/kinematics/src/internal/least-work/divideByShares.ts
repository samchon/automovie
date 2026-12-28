/**
 * Divide a value among coordinates by shares.
 *
 * Where one meets its range, the others take up the rest in proportion. What the ranges
 * cannot take goes beyond them by the shares, and whoever checks the ranges finds it.
 *
 * @param rate Optional rate of the whole value; when supplied with `outRates`, writes
 *   each coordinate's exact directional rate on the active linear piece.
 */
export function divideByShares(
  parts: readonly ISharedPart[],
  value: number,
  rate?: number,
  outRates?: number[],
): number[] {
  const count: number = parts.length;
  const values: number[] = parts.map(() => 0);
  const open = new Set(parts.keys());
  let left: number = value;
  let finalWhole: number = 0;
  let finalOpenCount: number = 0;
  let finalRatio: number = 0;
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
    if (sum === left || (!lower.length && !upper.length)) {
      finalWhole = whole;
      finalOpenCount = open.size;
      finalRatio = whole === 0 ? left / open.size : left / whole;
      break;
    }
    const fixed = !upper.length || (lower.length && sum > left) ? lower : upper;
    let taken: number = 0;
    for (const index of fixed) {
      taken += values[index]!;
      open.delete(index);
    }
    left -= taken;
  }
  const exhausted: boolean = open.size === 0;
  const result: number[] = exhausted
    ? values.map((one: number, part: number): number => one + left * parts[part]!.share)
    : values;
  if (outRates !== undefined && rate !== undefined) {
    if (rate === 0) {
      for (let i: number = 0; i < count; ++i) outRates[i] = 0;
    } else if (exhausted && left !== 0) {
      for (let i: number = 0; i < count; ++i) outRates[i] = parts[i]!.share * rate;
    } else {
      const dir: number = Math.sign(rate);
      // Determine which coordinates are free to move in direction `dir`:
      // strictly interior open coordinates, plus any coordinate sitting at a bound
      // whose unconstrained share equals that bound and `dir` moves inward.
      const active: number[] = [];
      let activeWhole: number = 0;
      for (let i: number = 0; i < count; ++i) {
        const part: ISharedPart = parts[i]!;
        if (part.least >= part.most) continue;
        const v: number = result[i]!;
        const canMove: boolean = dir > 0 ? v < part.most : v > part.least;
        if (!canMove) continue;
        if (open.has(i)) {
          // If at a bound with open status (e.g., exact hit), it can move inward.
          active.push(i);
          activeWhole += part.share;
        } else if (!exhausted) {
          // Fixed in an earlier pass: only reopens immediately if unconstrained target equals the bound.
          const target: number = finalWhole === 0
            ? finalRatio
            : finalRatio * part.share;
          if (target === v) {
            active.push(i);
            activeWhole += part.share;
          }
        } else {
          // All coordinates hit bounds with left === 0, and dir moves back inside the box.
          active.push(i);
          activeWhole += part.share;
        }
      }
      if (active.length === 0) {
        // Moving out of the box from an exact boundary: excess distributes by shares.
        for (let i: number = 0; i < count; ++i) outRates[i] = parts[i]!.share * rate;
      } else {
        for (let i: number = 0; i < count; ++i) outRates[i] = 0;
        if (activeWhole > 0) {
          for (const i of active) outRates[i] = (parts[i]!.share / activeWhole) * rate;
        } else {
          const equal: number = rate / active.length;
          for (const i of active) outRates[i] = equal;
        }
      }
    }
    void finalOpenCount;
  }
  return result;
}

/** One coordinate that takes a part of a turn or length. */
interface ISharedPart {
  /** Its part of the whole. */
  readonly share: number;

  /** Its range. */
  readonly least: number;
  readonly most: number;
}

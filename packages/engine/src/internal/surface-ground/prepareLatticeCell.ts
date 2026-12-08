import type { ILatticeCellResult } from "./ILatticeCellResult";

/**
 * Prepare a lattice for which of its cells a coordinate falls in, and how far
 * across it.
 *
 * Start from the nominal lattice coordinate. Compare the two candidate knots at
 * the world positions the builder actually sampled, so a rounded location still
 * returns its own height. Only search when the estimate misses its cell.
 */
export function prepareLatticeCell(
  origin: number,
  spacing: number,
  count: number,
): (point: number) => ILatticeCellResult {
  const last: number = Math.max(0, count - 2);
  const highest: number = Math.max(0, count - 1);
  return (point: number): ILatticeCellResult => {
    const coordinate: number = (point - origin) / spacing;
    const clamped: number = Math.min(Math.max(coordinate, 0), highest);
    const estimate: number = Math.min(Math.floor(clamped), last);
    let index: number = estimate;
    let from: number = origin + index * spacing;
    let to: number = origin + (index + 1) * spacing;
    if (count <= 1 || from >= to) return { index, fraction: clamped - index };

    if (point < from || point > to) {
      if (index === 0 && point < from) return { index, fraction: 0 };
      if (index === last && point > to) return { index, fraction: 1 };

      let low: number = point < from ? 0 : index + 1;
      let high: number = point < from ? index : count - 1;
      while (high - low > 1) {
        const middle: number = low + Math.floor((high - low) / 2);
        if (origin + middle * spacing <= point) low = middle;
        else high = middle;
      }
      index = low;
      from = origin + low * spacing;
      to = origin + high * spacing;
    }
    if (point <= from) return { index, fraction: 0 };
    if (point >= to) return { index, fraction: 1 };

    const width: number = to - from;
    return {
      index,
      fraction:
        index === estimate &&
        width === spacing &&
        from - origin === index * spacing
          ? clamped - index
          : (point - from) / width,
    };
  };
}

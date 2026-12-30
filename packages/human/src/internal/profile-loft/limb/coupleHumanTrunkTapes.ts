import type { layHumanNeckBase } from "./layHumanNeckBase";

/**
 * Solve the three measured changes together. The first two rows are
 * the free neck fit. Their remaining column follows from the change
 * of the same two tapes across chest levels. Before a second level
 * exists the back slide holds the upper section fixed and provides
 * its slope in mm per mm. The last row includes motion of the
 * side-neck endpoint in the vertical tape plane.
 *
 * A missing cut, pinned neck, singular response or step outside the
 * measured bracket leaves the bracketed path solve in charge.
 */
export function coupleHumanTrunkTapes(
  current: coupleHumanTrunkTapes.IReading,
  previous: coupleHumanTrunkTapes.IReading | { readonly slide: number },
  endpoint: readonly [lateral: number, forward: number],
  bounds: readonly [number, number],
  radius: number,
): { level: number; neck: readonly [number, number] } | undefined {
  const { block, place, path } = current;
  const [[a, b], [c, d]] = block.slopes;
  const determinant = a * d - b * c;
  if (!(Math.abs(determinant) > 1e-10 * Math.max(1, Math.abs(a * d), Math.abs(b * c))))
    return undefined;
  const sizeRate = endpoint[1] * block.depthRate[0];
  const widthRate = endpoint[0] + endpoint[1] * block.depthRate[1];
  let slope: number;
  let g = 0, h = 0;
  if ("slide" in previous) slope = previous.slide;
  else {
    const step = place - previous.place;
    if (!(Math.abs(step) > 1e-5)) return undefined;
    const size = block.size - previous.block.size;
    const wide = block.wide - previous.block.wide;
    g = (block.girth - previous.block.girth - a * size - b * wide) / step;
    h = (block.base - previous.block.base - c * size - d * wide) / step;
    slope = (path - previous.path - sizeRate * size - widthRate * wide) / step;
  }
  // Eliminate the two local variables. The chest level must still
  // shorten the path as it rises after both neck tapes are enforced.
  const offset = (c * block.girth - a * block.base) / determinant;
  const change = (c * g - a * h) / determinant;
  const radial = (b * block.base - d * block.girth) / determinant;
  const gain = (b * h - d * g) / determinant;
  const reduced = slope + sizeRate * gain + widthRate * change;
  if (!(reduced < 0)) return undefined;
  const rise = -(path + sizeRate * radial + widthRate * offset) / reduced;
  const level = place + rise;
  if (!(level >= bounds[0] && level <= bounds[1] && rise * path > 0)) return undefined;
  const dr = radial + gain * rise;
  const dw = offset + change * rise;
  const next = block.size + dr;
  if (!(next >= 0.8 * radius && next <= 1.2 * radius && Math.max(Math.abs(dr), Math.abs(dw)) <= radius / 4))
    return undefined;
  return { level, neck: [next, block.wide + dw] };
}

export namespace coupleHumanTrunkTapes {
  /** Signed differences in millimetres at a common fitted level. */
  export interface IReading {
    readonly block: layHumanNeckBase.IBlock;
    readonly place: number;
    readonly path: number;
  }
}

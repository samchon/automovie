import type { IHumanCageTape } from "./IHumanCageTape";

/**
 * A tape scales a transverse section of the loft. Carry its change along
 * each meridian to the two neighbouring anatomical levels. Independent
 * Hermite weights sum to one and have zero slope at a measured section.
 * Below the lowest tape the lower wall carries the whole hip adjustment.
 * The axilla fixes the upper end before the arm opening.
 */
export function humanCageTapeSupport(
  rows: readonly number[][],
  heights: readonly number[],
  landmarks: readonly number[],
  level: number,
): Pick<IHumanCageTape, "controls" | "influence"> {
  const index = landmarks.indexOf(level);
  const lower = landmarks[index - 1];
  const upper = landmarks[index + 1];
  if (index < 0 || upper === undefined || !(upper > level) ||
      (lower !== undefined && !(lower < level)))
    throw new RangeError("Expected ascending trunk tape levels.");
  const controls: number[] = [];
  const influence = new Map<number, number>();
  for (const [i, y] of heights.entries()) {
    if (y >= upper || (lower !== undefined && y <= lower)) continue;
    const t = y >= level ? (upper - y) / (upper - level)
      : lower === undefined ? 1 : (y - lower) / (level - lower);
    const weight = t * t * (3 - 2 * t);
    for (const id of rows[i]!) {
      if (id < 0) continue;
      controls.push(id);
      if (weight !== 1) influence.set(id, weight);
    }
  }
  return { controls, influence };
}

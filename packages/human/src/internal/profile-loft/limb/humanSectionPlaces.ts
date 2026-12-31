import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Split a loft at the ends of each change of section law.
 *
 * A joint, a tape and a cap can name the same ring. The ankle band runs
 * against the bone and a proximal cap runs towards decreasing stations.
 * Order the material stations once, independently of the sampling step.
 */
export function humanSectionPlaces(
  reach: IHumanLimbForm.IReach,
  landmarks: readonly number[],
): number[] {
  const { root, tip, band, crest, round, lean, level } = reach;
  const places: Set<number> = new Set(landmarks);
  places.add(root);
  if (reach.seat !== undefined) places.add(reach.seat);
  if (tip !== undefined) places.add(tip);
  for (const span of [band, crest, lean, ...(round ?? [])]) {
    if (!span) continue;
    places.add(span.from);
    places.add(span.to);
  }
  if (band?.middleSlope !== undefined) places.add((band.from + band.to) / 2);
  if (level) {
    places.add(level.until);
    places.add(level.turned);
  }
  return [...places].sort((a, b) => a - b);
}

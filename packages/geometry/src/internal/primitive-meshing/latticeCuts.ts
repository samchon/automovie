import { CLIP_EPSILON } from "./CLIP_EPSILON";

/*
 * Ascending cut coordinates: the span's two ends and every lattice line
 * strictly inside it.
 */
export function latticeCuts(
  min: number,
  max: number,
  origin: number,
  spacing: number,
  count: number,
): number[] {
  const values: number[] = [min, max];
  for (let index: number = 0; index < count; ++index) {
    const value: number = origin + index * spacing;
    if (value > min + CLIP_EPSILON && value < max - CLIP_EPSILON)
      values.push(value);
  }
  return [...new Set(values)].sort(
    (left: number, right: number): number => left - right,
  );
}

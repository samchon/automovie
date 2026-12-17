import { findVehicleCrossings } from "./findVehicleCrossings";

/** The stretches where a function is at or above zero, as `{ start, end }`. */
export function findVehicleStretchesAbove(
  f: (t: number) => number,
  edges: readonly number[],
): { start: number; end: number }[] {
  const cuts: number[] = findVehicleCrossings(f, edges);
  const bounds: number[] = [edges[0]!, ...cuts, edges.at(-1)!];
  const stretches: { start: number; end: number }[] = [];
  for (let i: number = 1; i < bounds.length; ++i) {
    const start: number = bounds[i - 1]!;
    const end: number = bounds[i]!;
    if (end > start && f((start + end) / 2) >= 0)
      stretches.push({ start, end });
  }
  return stretches;
}

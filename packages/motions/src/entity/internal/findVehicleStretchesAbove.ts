import { findVehicleCrossings } from "./findVehicleCrossings";

/* The stretches where a function is at or above zero, as [from, to] pairs. */
export function findVehicleStretchesAbove(
  f: (seconds: number) => number,
  edges: readonly number[],
): [number, number][] {
  const cuts: number[] = findVehicleCrossings(f, edges);
  const bounds: number[] = [edges[0]!, ...cuts, edges.at(-1)!];
  const stretches: [number, number][] = [];
  for (let i: number = 1; i < bounds.length; ++i) {
    const from: number = bounds[i - 1]!;
    const to: number = bounds[i]!;
    if (to > from && f((from + to) / 2) >= 0) stretches.push([from, to]);
  }
  return stretches;
}

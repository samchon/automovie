import { createConstructionProfileGridMiddle } from "./createConstructionProfileGridMiddle";

/** Interleave ordered marks with their midpoints, keeping the originals. */
export function createConstructionProfileGridInterleave(values: readonly number[]): number[] {
  const result: number[] = [values[0]!];
  for (let i: number = 1; i < values.length; i++)
    result.push(createConstructionProfileGridMiddle(values[i - 1]!, values[i]!), values[i]!);
  return result;
}

import type { IFlat } from "./IFlat";
import { cross } from "./cross";

/*
 * Counter-clockwise convex hull, merging points within the band; one or two
 * points for a degenerate set.
 */
export function hull(points: readonly IFlat[], band: number): IFlat[] {
  const sorted: IFlat[] = [...points].sort(
    (p: IFlat, q: IFlat): number => p.x - q.x || p.y - q.y,
  );
  const unique: IFlat[] = [];
  for (const p of sorted)
    if (
      !unique.some(
        (q: IFlat): boolean => Math.hypot(p.x - q.x, p.y - q.y) <= band,
      )
    )
      unique.push(p);
  if (unique.length <= 2) return unique;
  function half(list: readonly IFlat[]): IFlat[] {
    const chain: IFlat[] = [];
    for (const p of list) {
      while (
        chain.length >= 2 &&
        cross(chain[chain.length - 2]!, chain[chain.length - 1]!, p) <= 0
      )
        chain.pop();
      chain.push(p);
    }
    chain.pop();
    return chain;
  }
  const result: IFlat[] = [...half(unique), ...half([...unique].reverse())];
  if (result.length >= 3) return result;
  // Collinear: the two extreme points.
  return [unique[0]!, unique[unique.length - 1]!];
}

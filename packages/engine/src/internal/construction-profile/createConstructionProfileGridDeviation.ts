import type { CreateConstructionProfileGridPoint } from "./CreateConstructionProfileGridPoint";

/** Measure a point's distance from its chord's midpoint, in world mm. */
export function createConstructionProfileGridDeviation(point: CreateConstructionProfileGridPoint, a: CreateConstructionProfileGridPoint, b: CreateConstructionProfileGridPoint): number {
  const value: number = Math.hypot(
    ...point.map((v: number, k: number): number => v - (a[k]! / 2 + b[k]! / 2)),
  );
  return value;
}

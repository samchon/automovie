import type { ConstructionContactPortVec2 } from "./ConstructionContactPortVec2";

export function constructionContactPortCross(
  a: ConstructionContactPortVec2,
  b: ConstructionContactPortVec2,
): number {
  return a[0] * b[1] - a[1] * b[0];
}

import type { ConstructionContactPortVec2 } from "./ConstructionContactPortVec2";
import { constructionContactPortCross } from "./constructionContactPortCross";

export function radialDistance(
  ring: readonly ConstructionContactPortVec2[],
  ray: ConstructionContactPortVec2,
): number {
  let furthest: number = 0;
  for (const [i, p] of ring.entries()) {
    const q: ConstructionContactPortVec2 = ring[(i + 1) % ring.length]!;
    const edge: ConstructionContactPortVec2 = [q[0] - p[0], q[1] - p[1]];
    const determinant: number = constructionContactPortCross(ray, edge);
    if (determinant === 0) continue;
    const share: number = constructionContactPortCross(p, ray) / determinant;
    if (share >= -1e-12 && share <= 1 + 1e-12)
      furthest =
        Math.max(furthest, constructionContactPortCross(p, edge) / determinant);
  }
  return furthest;
}

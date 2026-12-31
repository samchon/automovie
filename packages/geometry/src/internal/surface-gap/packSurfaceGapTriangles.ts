import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import { buildSurfaceGapNodes } from "./buildSurfaceGapNodes";
import { encloseSurfaceGapNodes } from "./encloseSurfaceGapNodes";

/** Take triangles in the form in which gaps are read. */
export function packSurfaceGapTriangles(
  corners: Float64Array,
  { holds, seeds, floor, spread, grid }: Pick<ISurfaceGapBody, "holds" | "seeds" | "floor" | "spread" | "grid">,
): ISurfaceGapBody {
  const boxes: Float64Array = new Float64Array((2 * corners.length) / 3);
  for (let part: number = 0; part < corners.length / 9; ++part)
    for (let axis: number = 0; axis < 3; ++axis) {
      const one: number = corners[9 * part +
        axis]!, two: number = corners[9 * part +
        3 +
        axis]!, three: number = corners[9 * part +
        6 +
        axis]!;
      boxes[6 * part + axis] = Math.min(one, two, three);
      boxes[6 * part + 3 + axis] = Math.max(one, two, three);
    }
  const { nodes, skips, order } = buildSurfaceGapNodes(boxes);
  const ordered: Float64Array = new Float64Array(corners.length);
  for (const [place, part] of order.entries())
    ordered.set(corners.subarray(9 * part, 9 * part + 9), 9 * place);
  return {
    nodes,
    skips,
    cores: null,
    corners: ordered,
    holds,
    seeds,
    floor,
    ...encloseSurfaceGapNodes(nodes),
    spread,
    ...(grid && { grid }),
  };
}

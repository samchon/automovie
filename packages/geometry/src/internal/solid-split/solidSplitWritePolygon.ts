import type { ISolidSplitMeshWriter } from "./ISolidSplitMeshWriter";
import type { ISolidSplitVertex } from "./ISolidSplitVertex";

/** Retain crossed-face winding when triangulating its convex clipped polygon. */
export function solidSplitWritePolygon(
  writer: ISolidSplitMeshWriter,
  points: readonly ISolidSplitVertex[],
): void {
  writer.triangle(points[0]!, points[1]!, points[2]!);
  if (points.length === 4) writer.triangle(points[0]!, points[2]!, points[3]!);
}

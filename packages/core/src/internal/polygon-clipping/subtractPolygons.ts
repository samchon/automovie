import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type {
  IAutoMoviePlanarPoint,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";

import type { IPolygonSweep } from "./IPolygonSweep";
import { measureSweepBounds } from "./measureSweepBounds";
import { sweepPolygonDifference } from "./sweepPolygonDifference";

/**
 * Subtract rings from rings and return the regions left over.
 *
 * Corners snap to a power-of-two grid of at most 2^-23 of the widest reach
 * from the middle of all rings, where the sweep is exact. A corner that came
 * from the input keeps its input coordinates, and a new crossing lies on the
 * grid. Whatever is narrower than the grid disappears.
 *
 * @param subject Rings to keep, at least one corner in total.
 * @param clip Rings to remove. They may overlap one another.
 * @returns Regions with a counterclockwise outer ring and clockwise holes. A
 *   hole can meet its outer ring at one corner.
 */
export function subtractPolygons(
  subject: readonly (readonly IAutoMoviePlanarPoint[])[],
  clip: readonly (readonly IAutoMoviePlanarPoint[])[],
): IAutoMoviePlanarRegion[] {
  const { minX, minY, maxX, maxY }: IPolygonSweep.IBounds = measureSweepBounds(
    [...subject, ...clip].flat(),
  );
  const middle: IAutoMoviePlanarPoint = {
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  };
  const reach: number = Math.max(maxX - minX, maxY - minY) / 2;
  if (!(reach > 0)) return [];
  // One power below 2^25 absorbs the rounding of the logarithm.
  const scale: number = powBinary64(2, (24 - Math.ceil(Math.log2(reach))));

  const originals: Map<string, IAutoMoviePlanarPoint> = new Map();
  function keyOf({ x, y }: IAutoMoviePlanarPoint): string {
    return `${x},${y}`;
  }
  function snap(ring: readonly IAutoMoviePlanarPoint[]): IAutoMoviePlanarPoint[] {
    return ring.map((point: IAutoMoviePlanarPoint): IAutoMoviePlanarPoint => {
      const node: IAutoMoviePlanarPoint = {
        x: Math.round((point.x - middle.x) * scale),
        y: Math.round((point.y - middle.y) * scale),
      };
      const key: string = keyOf(node);
      if (!originals.has(key)) originals.set(key, point);
      return node;
    });
  }
  function restore(
    path: readonly IAutoMoviePlanarPoint[],
  ): IAutoMoviePlanarPoint[] {
    return path.map((node: IAutoMoviePlanarPoint): IAutoMoviePlanarPoint => {
      const { x, y }: IAutoMoviePlanarPoint = originals.get(keyOf(node)) ?? {
        x: middle.x + node.x / scale,
        y: middle.y + node.y / scale,
      };
      return { x, y };
    });
  }

  const regions: IAutoMoviePlanarRegion[] = [];
  function collect(nodes: readonly IPolygonSweep.INode[]): void {
    for (const { path, children } of nodes) {
      regions.push({
        outer: restore(path),
        holes: children.map(
          (hole: IPolygonSweep.INode): IAutoMoviePlanarPoint[] =>
            restore(hole.path),
        ),
      });
      for (const hole of children) collect(hole.children);
    }
  }
  collect(sweepPolygonDifference(subject.map(snap), clip.map(snap)));
  return regions;
}

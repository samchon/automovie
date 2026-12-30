import type { IAutoMovieMeshSectionChain } from "@automovie/interface";

import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import { placeRingInRing } from "../planar-outline/placeRingInRing";
import { joinSectionChains } from "./joinSectionChains";

/**
 * Read a cut's outer boundaries, largest area first.
 *
 * Open chains join end to end, nearest ends first while the gap stays within
 * `bridge`, or within `near`, where both ends are one point: tail to head
 * first, then with a chain reversed. A chain whose tail meets its head closes.
 * Pieces enclosed by another (even-odd at their first point) are dropped.
 */
export function encloseSectionChains(
  pieces: readonly IAutoMovieMeshSectionChain[],
  bridge: number,
  near: number,
): IEncloseResult {
  const closed: [number, number][][] = pieces
    .filter((l: IAutoMovieMeshSectionChain): boolean => l.closed)
    .map((l: IAutoMovieMeshSectionChain): [number, number][] => l.points);
  const open: [number, number][][] = pieces
    .filter(
      (l: IAutoMovieMeshSectionChain): boolean =>
        !l.closed && l.points.length >= 1,
    )
    .map((l: IAutoMovieMeshSectionChain): [number, number][] =>
      l.points.slice(),
    );
  const gaps: string[] = [];
  const unclosed: number = open.length === 0
    ? 0
    : joinSectionChains(open, closed, gaps, bridge, near);
  const loops: IEncloseLoop[] = closed
    .filter((p: [number, number][]): boolean => p.length >= 3)
    .map((points: [number, number][]): IEncloseLoop => {
      let minX: number = Infinity, minY: number = Infinity;
      let maxX: number = -Infinity, maxY: number = -Infinity;
      for (const [x, y] of points) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
      return { points, area: Math.abs(measureTuplePlanarArea(points)), minX, minY, maxX, maxY };
    });
  loops.sort(
    (x: { area: number }, y: { area: number }): number => y.area - x.area,
  );
  const outer: IAutoMovieMeshSectionChain[] = [];
  for (let k: number = 0; k < loops.length; ++k) {
    let inside: boolean = false;
    const current: IEncloseLoop = loops[k]!;
    const [x, y] = current.points[0]!;
    for (let m: number = 0; m < loops.length && !inside; ++m) {
      const around: IEncloseLoop = loops[m]!;
      if (around.area < current.area) break;
      // A strictly exterior first corner decides placeRingInRing immediately.
      if (m === k || x < around.minX || x > around.maxX || y < around.minY || y > around.maxY) continue;
      inside = placeRingInRing(current.points, around.points) > 0;
    }
    if (!inside) outer.push({ points: loops[k]!.points, closed: true });
  }
  return { outer, gaps, unclosed };
}

/** The outer boundaries `enclose` returns. */
interface IEncloseResult {
  outer: IAutoMovieMeshSectionChain[];
  gaps: string[];
  unclosed: number;
}

/** A closed ring with absolute area and a box in section coordinates. */
interface IEncloseLoop {
  points: [number, number][];
  area: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

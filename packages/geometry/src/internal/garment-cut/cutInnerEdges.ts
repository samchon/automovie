import type { IAutoMovieVector2 } from "@automovie/interface";

import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { CUT_MEET } from "./CUT_MEET";
import { cutCross } from "./cutCross";

/**
 * Lay drawn lines out as edges of the cloth inside a cut ring. Lines share a
 * vertex wherever they meet each other or the ring. The stretch that a line
 * spends inside a sewn-out dart has no cloth and gets no edge. A line of one point
 * is a vertex by itself.
 *
 * @returns The ring's vertices followed by the new ones, the edges of each line
 *   as pairs of them, those that are the ring's own apart in `borders`, and the
 *   vertex at each point of a line, or -1 where a dart leaves no cloth.
 */
export function cutInnerEdges(
  ring: readonly IAutoMovieVector2[],
  lines: readonly (readonly IAutoMovieVector2[])[],
  spacing?: number,
): {
  points: IAutoMovieVector2[];
  edges: [number, number][][];
  borders: [number, number][][];
  places: number[][];
} {
  const points: IAutoMovieVector2[] = [...ring];
  const corners: IAutoMovieVector2[] = lines.flat();
  const borders: [number, number][][] = lines.map(() => []);
  const edges: [number, number][][] = lines.map((line, row): [number, number][] => {
    const pairs: [number, number][] = [];
    if (line.length === 1 && pointInPlanarRing(line[0]!, ring)) vertex(line[0]!);
    for (let i: number = 1; i < line.length; ++i) {
      const a: IAutoMovieVector2 = line[i - 1]!;
      const b: IAutoMovieVector2 = line[i]!;
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      const length: number = Math.hypot(x, y);
      if (length <= CUT_MEET) continue;
      const at = (t: number): IAutoMovieVector2 =>
        t === 0 ? a : t === 1 ? b : { x: a.x + x * t, y: a.y + y * t };
      const stops: number[] = [0, 1, ...cutCross(a, b, lines)];
      for (const p of [...points, ...corners]) {
        const t: number = ((p.x - a.x) * x + (p.y - a.y) * y) / (length * length);
        if (t > 0 && t < 1 && Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t) <= CUT_MEET) stops.push(t);
      }
      stops.sort((s: number, t: number): number => s - t);
      let last: number = 0;
      for (const stop of stops) {
        if ((stop - last) * length <= CUT_MEET || (stop < 1 && (1 - stop) * length <= CUT_MEET)) continue;
        const from: number = vertex(at(last));
        const to: number = vertex(at(stop));
        const gap: number = Math.abs(from - to);
        const outline: boolean = from < ring.length && to < ring.length && (gap === 1 || gap === ring.length - 1);
        if (outline) borders[row]!.push([from, to]);
        else if (pointInPlanarRing(at((last + stop) / 2), ring)) {
          const steps: number = spacing ? Math.ceil((stop - last) * length / spacing) : 1;
          if (steps >= 0xffffffff) throw new RangeError("Too many stations on a drawn line");
          let previous: number = from;
          for (let j: number = 1; j <= steps; ++j) {
            const next: number = j === steps ? to : vertex(at(last + (stop - last) * (j / steps)));
            pairs.push([previous, next]);
            previous = next;
          }
        }
        last = stop;
      }
    }
    return pairs;
  });
  return { points, edges, borders, places: lines.map((line) => line.map(find)) };

  function find(p: IAutoMovieVector2): number {
    return points.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) <= CUT_MEET);
  }

  function vertex(p: IAutoMovieVector2): number {
    const known: number = find(p);
    return known >= 0 ? known : points.push(p) - 1;
  }
}

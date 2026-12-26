import type { IAutoMovieVector2 } from "@automovie/interface";

import { placeInRing } from "../planar-outline/placeInRing";
import { cutCross } from "./cutCross";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Lay drawn lines out as edges of the cloth between a cut ring and its holes. Lines share a
 * vertex wherever they meet each other or the ring. The stretch that a line
 * spends inside a sewn-out dart has no cloth and gets no edge. A line of one point
 * is a vertex by itself.
 *
 * @param rings The outline and the rim of each hole inside it.
 * @param near Metres within which two stations share one vertex.
 * @returns The rings' vertices followed by the new ones, the edges of each line
 *   as pairs of them, those that are a ring's own apart in `borders`, and the
 *   vertex at each point of a line, or -1 where a dart leaves no cloth.
 */
export function cutInnerEdges(
  rings: readonly (readonly IAutoMovieVector2[])[],
  lines: readonly (readonly IAutoMovieVector2[])[],
  near: number,
  spacing?: number,
): {
  points: IAutoMovieVector2[];
  edges: [number, number][][];
  borders: [number, number][][];
  places: number[][];
} {
  const meet: number = 2 * near;
  const points: IAutoMovieVector2[] = rings.flat();
  /** Neighbours along a ring. */
  const outline: Set<string> = new Set();
  let start: number = 0;
  for (const { length } of rings) {
    for (let i: number = 0; i < length; ++i) {
      const [a, b]: [number, number] = [start + i, start + (i + 1) % length];
      outline.add(`${a}:${b}`).add(`${b}:${a}`);
    }
    start += length;
  }
  const corners: IAutoMovieVector2[] = lines.flat();
  const borders: [number, number][][] = lines.map(() => []);
  const edges: [number, number][][] = lines.map((
    line,
    row,
  ): [number, number][] => {
    const pairs: [number, number][] = [];
    if (line.length === 1 && cloth(line[0]!)) vertex(line[0]!);
    for (let i: number = 1; i < line.length; ++i) {
      const a: IAutoMovieVector2 = line[i - 1]!;
      const b: IAutoMovieVector2 = line[i]!;
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      const length: number = hypotBinary64(x, y);
      if (length <= meet) continue;
      const at = (t: number): IAutoMovieVector2 =>
        t === 0 ? a : t === 1 ? b : { x: a.x + x * t, y: a.y + y * t };
      const stops: number[] = [0, 1, ...cutCross(a, b, lines, near)];
      for (const p of [...points, ...corners]) {
        const t: number = ((p.x - a.x) * x + (p.y - a.y) * y) / (length * length);
        if (
          t > 0 && t < 1 && hypotBinary64(p.x - a.x - x * t, p.y - a.y - y * t) <= meet
        )
          stops.push(t);
      }
      stops.sort((s: number, t: number): number => s - t);
      let last: number = 0;
      for (const stop of stops) {
        if (
          (stop - last) * length <= meet || (stop < 1 && (1 - stop) * length <= meet)
        )
          continue;
        const from: number = vertex(at(last));
        const to: number = vertex(at(stop));
        if (outline.has(`${from}:${to}`)) borders[row]!.push([from, to]);
        else if (cloth(at((last + stop) / 2))) {
          const steps: number = spacing ? Math.ceil((stop - last) * length / spacing) : 1;
          if (steps >= 0xffffffff)
            throw new RangeError("Too many stations on a drawn line");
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
  return {
    points,
    edges,
    borders,
    places: lines.map((line) => line.map(find)),
  };

  /** Whether a point lies inside the outline and outside every hole. */
  function cloth(p: IAutoMovieVector2): boolean {
    return rings.reduce(
      (inside, ring) => inside !== placeInRing(p, ring) > 0,
      false,
    );
  }

  function find(p: IAutoMovieVector2): number {
    return points.findIndex((q) => hypotBinary64(p.x - q.x, p.y - q.y) <= meet);
  }

  function vertex(p: IAutoMovieVector2): number {
    const known: number = find(p);
    return known >= 0 ? known : points.push(p) - 1;
  }
}

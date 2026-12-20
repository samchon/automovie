import type { IAutoMovieVector2 } from "@automovie/interface";

import { earClip } from "../planar-region/earClip";
import { planarRingFailure } from "../planar-region/planarRingFailure";

/**
 * Keep every sewing station on the ear-clipped boundary. Both faces incident
 * to a long interior edge split it at the same material vertex. A shorter
 * unsplit edge stays whole on both sides.
 */
export function cutTriangles(
  ring: number[],
  flat: IAutoMovieVector2[],
  panels: string[],
  indices: number[],
  spacing?: number,
): void {
  const failure: string | null = planarRingFailure(ring.map((i: number): IAutoMovieVector2 => flat[i]!), panels[ring[0]!]!);
  if (failure) throw new RangeError(failure);
  const stack: number[] = earClip(flat, ring);
  const midpoints: Map<string, number> = new Map();
  while (stack.length) {
    let a: number = stack.pop()!;
    let c: number = stack.pop()!;
    let b: number = stack.pop()!;
    if (spacing) {
      const ab: number = length(a, b);
      const bc: number = length(b, c);
      const ca: number = length(c, a);
      if (Math.max(ab, bc, ca) > 1.43 * spacing) {
        if (bc >= ca && bc > ab) [a, b, c] = [b, c, a];
        else if (ca > ab && ca > bc) [a, b, c] = [c, a, b];
        const key: string = a < b ? `${a}:${b}` : `${b}:${a}`;
        let m: number | undefined = midpoints.get(key);
        if (m === undefined) {
          m = flat.length;
          flat.push({ x: (flat[a]!.x + flat[b]!.x) / 2, y: (flat[a]!.y + flat[b]!.y) / 2 });
          panels.push(panels[a]!);
          if (!length(a, m) || !length(m, b)) throw new RangeError("Collapsed material midpoint");
          midpoints.set(key, m);
        }
        stack.push(a, m, c, m, b, c);
        continue;
      }
    }
    indices.push(a, b, c);
  }

  function length(a: number, b: number): number {
    return Math.hypot(flat[b]!.x - flat[a]!.x, flat[b]!.y - flat[a]!.y);
  }
}

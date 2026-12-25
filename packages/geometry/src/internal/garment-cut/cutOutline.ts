import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { cutGaps } from "./cutGaps";
import { cutHoles } from "./cutHoles";
import { cutMeet } from "./cutMeet";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * The line a panel is cut along: each edge offset to its right by its allowance, and two
 * neighbours met. Edges in one line with unequal allowances keep the step between them.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): an offset by segments
 */
export function cutOutline(
  panel: IAutoMovieGarmentPanel,
): IAutoMovieGarmentCut.IOutline {
  const ring: IAutoMovieVector2[] = [];
  const allowances: number[] = [];
  const offsets: [IAutoMovieVector2, IAutoMovieVector2][] = [];
  for (const edge of panel.edges)
    for (let i: number = 1; i < edge.points.length; ++i) {
      const p: IAutoMovieVector2 = edge.points[i - 1]!;
      const q: IAutoMovieVector2 = edge.points[i]!;
      ring.push(p);
      allowances.push(edge.allowance);
      const scale: number = edge.allowance / hypotBinary64(q.x - p.x, q.y - p.y);
      const x: number = scale * (q.y - p.y);
      const y: number = scale * (p.x - q.x);
      offsets.push([
        { x: p.x + x, y: p.y + y },
        { x: q.x + x, y: q.y + y },
      ]);
    }
  const grossArea: number = area(ring);
  const points: IAutoMovieVector2[] = [];
  for (const [i, [c, d]] of offsets.entries()) {
    const previous: number = (i + offsets.length - 1) % offsets.length;
    const [a, b] = offsets[previous]!;
    const p = ring[previous]!, q = ring[i]!, r = ring[(i + 1) % ring.length]!;
    // Collinear stations on one run can have different segment lengths.
    // Their unit normals can differ by a rounding bit after scaling.
    if ((b.x === c.x &&
      b.y === c.y) || (allowances[i] === allowances[previous] &&
      (q.x - p.x) * (r.y - q.y) === (q.y - p.y) * (r.x - q.x))) points.push(b);
    else if (allowances[i] === allowances[previous] &&
      (q.x - p.x) * (r.x - q.x) + (q.y - p.y) * (r.y - q.y) >= 0) {
      // The miter displacement has projection h on both outward unit
      // normals. Use h(u + v)/(1 + u·v) for forward turns, where the
      // denominator is at least one even on a subdivided straight hem.
      const x = q.x - p.x, y = q.y - p.y;
      const s = r.x - q.x, t = r.y - q.y;
      const first = hypotBinary64(x, y), second = hypotBinary64(s, t);
      const factor = allowances[i]! / (1 + (x * s + y * t) / (first * second));
      points.push({
        x: q.x + factor * (y / first + t / second),
        y: q.y - factor * (x / first + s / second),
      });
    } else {
      const m: IAutoMovieVector2 | undefined = cutMeet(a, b, c, d);
      if (m) points.push(m);
      else points.push(b, c);
    }
  }
  const holes: IAutoMovieVector2[][] = [...cutGaps(panel), ...cutHoles({ ...panel, darts: [] })];
  return { panel: panel.id, points, ...(holes.length && { holes }), grossArea, cutArea: area(points) };

  function area(loop: IAutoMovieVector2[]): number {
    const error: string | null = planarRingFailure(loop, panel.id);
    if (error) throw new RangeError(error);
    const result: number = measurePlanarArea(loop);
    // Own planar area sum can overflow binary64 on extreme loops.
    if (result <= 0 || result === Infinity)
      throw new RangeError(`Piece ${panel.id} needs a representable counterclockwise loop`);
    return result;
  }
}

import type { IAutoMovieGarmentCut, IAutoMovieGarmentPanel, IAutoMovieVector2 } from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import { cutMeet } from "./cutMeet";

// FreeSewing 8a8de5a271d9 packages/core/src/path.mjs:1519-1524.
// Offset to the right of each oriented segment. Intersect adjacent
// displaced lines, retaining the step between collinear unequal offsets.
export function cutOutline(panel: IAutoMovieGarmentPanel): IAutoMovieGarmentCut.IOutline {
  const ring: IAutoMovieVector2[] = [];
  const offsets: [IAutoMovieVector2, IAutoMovieVector2][] = [];
  for (const edge of panel.edges)
    for (let i: number = 1; i < edge.points.length; ++i) {
      const p: IAutoMovieVector2 = edge.points[i - 1]!;
      const q: IAutoMovieVector2 = edge.points[i]!;
      ring.push(p);
      const scale: number = edge.allowance / Math.hypot(q.x - p.x, q.y - p.y);
      const x: number = scale * (q.y - p.y);
      const y: number = scale * (p.x - q.x);
      offsets.push([{ x: p.x + x, y: p.y + y }, { x: q.x + x, y: q.y + y }]);
    }
  const grossArea: number = area(ring);
  const points: IAutoMovieVector2[] = [];
  for (const [i, [c, d]] of offsets.entries()) {
    const [a, b] = offsets[(i + offsets.length - 1) % offsets.length]!;
    if (b.x === c.x && b.y === c.y) points.push(b);
    else {
      const m: IAutoMovieVector2 | undefined = cutMeet(a, b, c, d);
      if (m) points.push(m);
      else points.push(b, c);
    }
  }
  return { panel: panel.id, points, grossArea, cutArea: area(points) };

  function area(loop: IAutoMovieVector2[]): number {
    const error: string | null = planarRingFailure(loop, panel.id);
    if (error) throw new RangeError(error);
    const result: number = measurePlanarArea(loop);
    if (!(result > 0 && Number.isFinite(result)))
      throw new RangeError(`Piece ${panel.id} needs a finite counterclockwise loop`);
    return result;
  }
}

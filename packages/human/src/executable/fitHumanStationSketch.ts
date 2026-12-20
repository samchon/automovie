import type { IAutoMovieVector2 } from "@automovie/interface";

import { admitHumanSketchSpan } from "./admitHumanSketchSpan";
import type { prepareHumanStationCut } from "./prepareHumanStationCut";

/**
 * Fit a smooth closed section in its transported plane. The least-squares
 * handle lengths and split tangents follow Blender 93044e114a5b,
 * extern/curve_fit_nd/intern/curve_fit_cubic.c:758–850,1252–1292.
 * Keep only the fitted controls and the source face interval of each span.
 */
export function fitHumanStationSketch(
  cut: ReturnType<ReturnType<typeof prepareHumanStationCut>>,
  onSpan?: (first: number, parameters: readonly number[], control: readonly IAutoMovieVector2[]) => void,
): { control: IAutoMovieVector2[]; firstFace: number; lastFace: number }[] {
  const { points, faces } = cut;
  const n: number = points.length;
  if (n < 3 || faces.length !== n) throw new RangeError("Incomplete station contour.");
  const edges: IAutoMovieVector2[] = points.map((point: IAutoMovieVector2, i: number): IAutoMovieVector2 => {
    const next: IAutoMovieVector2 = points[(i + 1) % n]!;
    return unit(next.x - point.x, next.y - point.y);
  });
  const tangents: IAutoMovieVector2[] = edges.map((edge: IAutoMovieVector2, i: number): IAutoMovieVector2 => {
    const prior: IAutoMovieVector2 = edges[(i + n - 1) % n]!;
    return unit(edge.x + prior.x, edge.y + prior.y);
  });
  const result: ReturnType<typeof fitHumanStationSketch> = [];
  const closed: IAutoMovieVector2[] = [...points, points[0]!];
  function fit(first: number, last: number): void {
    const span: IAutoMovieVector2[] = closed.slice(first, last + 1);
    const start: IAutoMovieVector2 = span[0]!;
    const end: IAutoMovieVector2 = span[span.length - 1]!;
    const left: IAutoMovieVector2 = tangents[first]!;
    const right: IAutoMovieVector2 = tangents[last % n]!;
    const distance: number[] = [0];
    for (let i: number = 1; i < span.length; ++i)
      distance.push(distance[i - 1]! + Math.hypot(span[i]!.x - span[i - 1]!.x, span[i]!.y - span[i - 1]!.y));
    const length: number = distance[distance.length - 1]!;
    const parameters: number[] = distance.map((value: number): number => value / length);
    let xx: number = 0;
    let xy: number = 0;
    let yy: number = 0;
    let dx: number = 0;
    let dy: number = 0;
    for (const [i, p] of span.entries()) {
      const t: number = parameters[i]!;
      const s: number = 1 - t;
      const weight: number = t * t * (3 - 2 * t);
      for (const axis of ["x", "y"] as const) {
        const a: number = 3 * s * s * t * left[axis];
        const b: number = -3 * s * t * t * right[axis];
        const d: number = p[axis] - start[axis] - weight * (end[axis] - start[axis]);
        xx += a * a;
        xy += a * b;
        yy += b * b;
        dx += a * d;
        dy += b * d;
      }
    }
    const determinant: number = xx * yy - xy * xy;
    const a: number = (dx * yy - dy * xy) / determinant;
    const b: number = (dy * xx - dx * xy) / determinant;
    const chord: number = Math.hypot(end.x - start.x, end.y - start.y);
    const handles: [number, number][] = [[chord / 3, chord / 3]];
    if (span.length === 2) {
      const reach: number = Math.min(chord / 3, 1 / 5000);
      handles.push([reach, reach], [reach / 2, reach / 2]);
    }
    if (determinant > 0 && a > 0 && b > 0) handles.unshift([a, b]);
    for (const [u, v] of handles) {
      const control: IAutoMovieVector2[] = [
        start, { x: start.x + u * left.x, y: start.y + u * left.y },
        { x: end.x - v * right.x, y: end.y - v * right.y }, end,
      ];
      if ((control[1]!.x !== start.x || control[1]!.y !== start.y) &&
          (control[2]!.x !== end.x || control[2]!.y !== end.y) &&
          admitHumanSketchSpan(control, span, parameters)) {
        result.push({ control, firstFace: faces[first]!, lastFace: faces[last - 1]! });
        onSpan?.(first, parameters, control);
        return;
      }
    }
    if (last === first + 1)
      throw new RangeError(`Face ${faces[first]} needs a finer smooth transition.`);
    const middle: number = Math.floor((first + last) / 2);
    fit(first, middle);
    fit(middle, last);
  }
  const opposite: number = Math.floor(n / 2);
  fit(0, opposite);
  fit(opposite, n);
  return result;
}

function unit(x: number, y: number): IAutoMovieVector2 {
  const length: number = Math.hypot(x, y);
  if (!(length > 0 && Number.isFinite(length))) throw new RangeError("Undefined smooth station tangent.");
  return { x: x / length, y: y / length };
}

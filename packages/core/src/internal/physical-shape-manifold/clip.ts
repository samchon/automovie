import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { clipConvexInterval } from "../segment-geometry/clipConvexInterval";
import type { IFlat } from "./IFlat";
import { cross } from "./cross";
import { cut } from "./cut";

/*
 * A polygon (Sutherland-Hodgman) or a segment (Cyrus-Beck) clipped by a
 * counter-clockwise convex polygon.
 */
export function clip(subject: IFlat[], window: IFlat[]): IFlat[] {
  const sides: ((point: IFlat) => number)[] = window.map(
    (p: IFlat, i: number): ((point: IFlat) => number) => {
      const q: IFlat = window[i + 1 < window.length ? i + 1 : 0]!;
      return (point: IFlat): number => cross(p, q, point);
    },
  );
  if (subject.length === 2) {
    const s: IFlat = subject[0]!;
    const e: IFlat = subject[1]!;
    const kept: [number, number] | undefined = clipConvexInterval(sides, s, e);
    if (kept === undefined) return [];
    const [low, high]: [number, number] = kept;
    const dx: number = e.x - s.x;
    const dy: number = e.y - s.y;
    const first: IFlat = { x: s.x + dx * low, y: s.y + dy * low };
    return low === high
      ? [first]
      : [first, { x: s.x + dx * high, y: s.y + dy * high }];
  }
  let output: IFlat[] = subject;
  for (const side of sides) output = clipPlanarPolygonEdge(output, side, 0, cut);
  return output;
}

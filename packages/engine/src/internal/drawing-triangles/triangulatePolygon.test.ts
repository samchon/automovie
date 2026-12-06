import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { triangulatePolygon } from "./triangulatePolygon";

const area = (polygon: readonly IAutoMoviePlanarPoint[], [a, b, c]: [number, number, number]): number => {
  const p: IAutoMoviePlanarPoint = polygon[a]!;
  const q: IAutoMoviePlanarPoint = polygon[b]!;
  const r: IAutoMoviePlanarPoint = polygon[c]!;
  return ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) / 2;
};
const ARROW: IAutoMoviePlanarPoint[] = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 4 },
  { x: 2, y: 1 },
  { x: 0, y: 4 },
];

void test("cuts a concave polygon into counter-clockwise triangles covering its area", (): void => {
  const triangles: Array<[number, number, number]> = triangulatePolygon(ARROW);
  assert.equal(triangles.length, 3);
  assert.ok(triangles.every((t: [number, number, number]): boolean => area(ARROW, t) > 0));
  assert.equal(triangles.reduce((sum: number, t: [number, number, number]): number => sum + area(ARROW, t), 0), 10);
});

void test("walks a clockwise polygon counter-clockwise", (): void => {
  const clockwise: IAutoMoviePlanarPoint[] = [...ARROW].reverse();
  const triangles: Array<[number, number, number]> = triangulatePolygon(clockwise);
  assert.ok(triangles.every((t: [number, number, number]): boolean => area(clockwise, t) > 0));
  assert.equal(triangles.reduce((sum: number, t: [number, number, number]): number => sum + area(clockwise, t), 0), 10);
});

void test("refuses fewer than three corners and a self-crossing ring", (): void => {
  assert.throws(
    () => triangulatePolygon([{ x: 0, y: 0 }, { x: 1, y: 0 }]),
    /a polygon needs at least 3 corners to triangulate, but had 2/,
  );
  assert.throws(() =>
    triangulatePolygon([
      { x: 0, y: 0 },
      { x: 2, y: 2 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ]),
  );
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { canonicalRegion } from "./canonicalRegion";
import { trianglesOf } from "./trianglesOf";

const p = (x: number, y: number) => ({ x, y });

/** Twice the signed area of each triangle, by its indices into the points. */
function areas(points: readonly { x: number; y: number }[], triangles: readonly number[]): number[] {
  const out: number[] = [];
  for (let k: number = 0; k < triangles.length; k += 3) {
    const [a, b, c] = [points[triangles[k]!]!, points[triangles[k + 1]!]!, points[triangles[k + 2]!]!];
    out.push((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  }
  return out;
}

describe("trianglesOf", () => {
  test("cuts a simple n-gon into n - 2 counter-clockwise triangles covering its area", () => {
    const admitted = canonicalRegion([p(0, 0), p(4, 0), p(4, 1), p(1, 1), p(1, 3), p(0, 3)], [], "ell");
    assert.ok(admitted.success);
    const region = admitted.value;
    const triangles = trianglesOf(region.points, region.rings);
    const twice = areas(region.points, triangles);
    assert.equal(twice.length, 4);
    assert.ok(twice.every((a: number): boolean => a > 0));
    assert.equal(twice.reduce((a: number, b: number): number => a + b, 0) / 2, region.area);
  });

  test("covers a ring less its hole", () => {
    const admitted = canonicalRegion([p(0, 0), p(4, 0), p(4, 4), p(0, 4)], [[p(1, 1), p(1, 3), p(3, 3), p(3, 1)]], "frame");
    assert.ok(admitted.success);
    const region = admitted.value;
    const triangles = trianglesOf(region.points, region.rings);
    const twice = areas(region.points, triangles);
    // Without a point in the inside there are corners + 2 holes - 2 of them.
    assert.equal(twice.length, 8);
    assert.ok(twice.every((a: number): boolean => a > 0));
    assert.equal(twice.reduce((a: number, b: number): number => a + b, 0) / 2, 12);
    assert.deepEqual([...new Set(triangles)].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
  });

  test("cuts a region with a hole among others, and keeps a point on a straight side", () => {
    // Four bars stand around the small hole in the middle.
    const bar = (x: number, y: number, width: number, height: number) => [p(x, y), p(x + width, y), p(x + width, y + height), p(x, y + height)];
    const holes = [bar(9, 9, 2, 2), bar(4, 7, 10, 1), bar(15, 4, 1, 10), bar(6, 12, 8, 1), bar(4, 9, 1, 7)];
    const admitted = canonicalRegion([p(0, 0), p(10, 0), p(20, 0), p(20, 20), p(0, 20)], holes, "plate");
    assert.ok(admitted.success);
    const { points, rings, area } = admitted.value;
    const triangles = trianglesOf(points, rings);
    const twice = areas(points, triangles);
    // Without a point in the inside there are corners + 2 holes - 2 of them.
    assert.equal(twice.length, 25 + 10 - 2);
    assert.ok(twice.every((a: number): boolean => a > 0));
    assert.equal(twice.reduce((a: number, b: number): number => a + b, 0) / 2, 400 - 4 - 10 - 10 - 8 - 7);
    assert.equal(area, 400 - 4 - 10 - 10 - 8 - 7);
    assert.equal(new Set(triangles).size, 25);
  });

  test("cuts a ring that is thinner than the rounding of its corners", () => {
    const h: number = 2 ** -54;
    assert.deepEqual(trianglesOf([p(0, 0), p(1, -h), p(2, 0), p(1, h)], [{ start: 0, count: 4 }]), [0, 1, 3, 1, 2, 3]);
  });
});

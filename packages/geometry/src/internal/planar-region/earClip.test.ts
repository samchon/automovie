import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { planarRounding } from "../planar-area/planarRounding";
import { earClip } from "./earClip";
import { isEar } from "./isEar";

describe("earClip", () => {
  test("cuts a convex ring into n − 2 counter-clockwise triangles", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ];
    assert.deepEqual(earClip(square, [0, 1, 2, 3]), [3, 0, 1, 1, 2, 3]);
  });

  test("keeps every boundary vertex of a straight subdivision", () => {
    const strip = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 0, y: 1 },
    ];
    const triangles: number[] = earClip(strip, [0, 1, 2, 3, 4])!;
    assert.equal(triangles.length, 9);
    assert.ok(triangles.includes(1));
  });

  test("cuts a ring that is thinner than the rounding of its corners", () => {
    const h: number = 2 ** -54;
    const sliver = [{ x: 0, y: 0 }, { x: 1, y: -h }, { x: 2, y: 0 }, { x: 1, y: h }];
    assert.deepEqual([0, 1, 2, 3].map((at) => isEar(sliver, [0, 1, 2, 3], at, planarRounding(sliver, "x", "y"))), [false, false, false, false]);
    assert.deepEqual(earClip(sliver, [0, 1, 2, 3]), [3, 0, 1, 1, 2, 3]);
  });

  test("gives no triangles of a ring with no ear", () => {
    const line = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ];
    assert.equal(earClip(line, [0, 1, 2, 3]), null);
  });
});

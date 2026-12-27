import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { mitreRings } from "./mitreRings";

const place = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const outline = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

describe("mitreRings", () => {
  test("cuts a corner by the plane that halves its turn", () => {
    const rings = mitreRings([place(0, 0, 0), place(5, 0, 0), place(5, 0, 5)], outline, place(0, 1, 0));
    assert.deepEqual(rings.map(({ along }) => along), [0, 5, 10]);
    assert.ok(rings[0]!.points.every(({ x }) => x === 0));
    // The plane through the corner across the bisector of both lengths.
    assert.ok(rings[1]!.points.every(({ x, z }) => Math.abs(x - 5 + z) <= 1e-12));
    assert.deepEqual(rings[1]!.points.map(({ y }) => Math.round(y * 1e9) / 1e9).sort(), [-1, -1, 1, 1]);
    assert.ok(rings[2]!.points.every(({ z }) => Math.abs(z - 5) <= 1e-12));
  });

  test("leaves out a repeated point and stands square where the way turns back", () => {
    assert.equal(mitreRings([place(0, 0, 0), place(0, 0, 0), place(1, 0, 0)], outline).length, 2);
    assert.deepEqual(mitreRings([place(1, 0, 0), place(1, 0, 0)], outline), []);
    const told: number[] = [];
    const rings = mitreRings([place(0, 0, 0), place(5, 0, 0), place(1, 0, 0)], outline, undefined, (at) => told.push(at));
    assert.deepEqual(told, [1]);
    assert.ok(rings[1]!.points.every(({ x }) => x === 5));
  });
});

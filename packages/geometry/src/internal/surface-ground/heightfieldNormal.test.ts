import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { heightfieldNormal } from "./heightfieldNormal";

describe("heightfieldNormal", () => {
  test("reads the normal of a cell's bilinear slopes", () => {
    // Corners 0, 3, 0, 3 over 4 m: rises 3 m per 4 m in x, flat in z.
    assert.deepEqual(heightfieldNormal([0, 3, 0, 3], 0.5, 0.5, 4, 4), { x: -0.6, y: 0.8, z: 0 });
  });

  test("reads a zero-width axis as flat", () => {
    assert.deepEqual(heightfieldNormal([0, 3, 0, 3], 0.5, 0.5, 0, 4), { x: 0, y: 1, z: 0 });
  });

  test("tilts toward the horizontal where the slope quotient overflows", () => {
    const max: number = Number.MAX_VALUE;
    const normal = heightfieldNormal([-max, max, -max, max], 0.5, 0.5, 2 ** -10, 1)!;
    assert.equal(normal.x, -1);
    assert.equal(normal.z, 0);
    assert.ok(normal.y > 0 && normal.y < 1e-300);
  });

  test("derives the normal of x + 2z independently and keeps large footprints and cancelling slopes", () => {
    // f(x, z) = x + 2z over the unit cell: corners (0, 1, 2, 3), gradient (1, 2).
    const normal = heightfieldNormal([0, 1, 2, 3], 0.5, 0.5, 1, 1)!;
    const scale: number = Math.sqrt(1 + 1 + 4);
    assert.ok(Math.abs(normal.x! - -1 / scale) <= 1e-15);
    assert.ok(Math.abs(normal.y! - 1 / scale) <= 1e-15);
    assert.ok(Math.abs(normal.z! - -2 / scale) <= 1e-15);
    // Large footprint: the same slope over a wide cell keeps the same normal.
    const wide = heightfieldNormal([0, 1000, 2000, 3000], 0.5, 0.5, 1000, 1000)!;
    assert.ok(Math.abs(wide.x! - normal.x!) <= 1e-15 && Math.abs(wide.z! - normal.z!) <= 1e-15);
    // Cancelling slope: opposite edge rises cancel in both directions, so the normal faces straight up.
    const flat = heightfieldNormal([0, 1, 1, 0], 0.5, 0.5, 1, 1)!;
    assert.ok(Math.abs(flat.x!) <= 1e-15 && Math.abs(flat.z!) <= 1e-15 && Math.abs(flat.y! - 1) <= 1e-15);
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareImplicitGridLookup } from "./prepareImplicitGridLookup";

describe("prepareImplicitGridLookup", (): void => {
  test("adjacent cells reuse their face and visiting the full volume samples each node once", (): void => {
    const visits: Uint8Array = new Uint8Array(32 * 32 * 32);
    let calls: number = 0;
    const read: (
      x: number, y: number, z: number, gradient?: Float64Array,
    ) => number = prepareImplicitGridLookup(
      [0, 0, 0, 31, 31, 31],
      [32, 32, 32],
      (x: number, y: number, z: number, gradient: Float64Array): number => {
        ++calls;
        visits[x + 32 * y + 1024 * z]!++;
        gradient[0] = y;
        gradient[1] = x;
        gradient[2] = 1;
        return x * y + z;
      },
    );
    const normal: Float64Array = new Float64Array(3).fill(1);
    assert.equal(read(-1, 0, 0, normal), 0);
    assert.equal(normal[0] + normal[1] + normal[2], 0);
    assert.equal(calls, 0);
    // A trilinear field with binary fractions must reproduce its value and gradient exactly.
    assert.equal(read(30.5, 1.25, 2.5), 40.625);
    assert.equal(calls, 8);
    assert.equal(read(29.5, 1.25, 2.5), 39.375);
    assert.equal(calls, 12);
    assert.equal(read(30.5, 1.25, 2.5, normal), 40.625);
    assert.equal(normal[0], 1.25);
    assert.equal(normal[1], 30.5);
    assert.equal(normal[2], 1);
    assert.equal(calls, 12);
    for (let k: number = 30; k >= 0; k -= 2)
      for (let i: number = 0; i <= 30; i += 2)
        for (let j: number = 30; j >= 0; j -= 2)
          read(i + 0.5, j + 0.5, k + 0.5);
    assert.equal(calls, visits.length);
    assert.ok(visits.every((n: number): boolean => n === 1));
    assert.equal(read(0, 0, 0), 0);
    assert.equal(read(31, 31, 31), 992);
    assert.equal(calls, visits.length);
  });

  test("sparse 8^3 bricks reproduce trilinear values and gradients across brick boundaries on a large lattice", (): void => {
    let calls: number = 0;
    const read = prepareImplicitGridLookup(
      [0, 0, 0, 511, 511, 511],
      [512, 512, 512],
      (x: number, y: number, z: number, gradient: Float64Array): number => {
        ++calls;
        gradient[0] = 2;
        gradient[1] = -3;
        gradient[2] = 0.5;
        return 2 * x - 3 * y + 0.5 * z;
      },
    );
    const g: Float64Array = new Float64Array(3);
    // Straddles brick boundary (7 -> 8) along all three axes.
    const vBoundary: number = read(7.25, 7.5, 7.75, g);
    assert.equal(vBoundary, 2 * 7.25 - 3 * 7.5 + 0.5 * 7.75);
    assert.deepEqual(Array.from(g), [2, -3, 0.5]);
    assert.equal(calls, 8);
    // Interior of a single brick far away.
    const vInterior: number = read(250.5, 130.25, 401.75, g);
    assert.equal(vInterior, 2 * 250.5 - 3 * 130.25 + 0.5 * 401.75);
    assert.deepEqual(Array.from(g), [2, -3, 0.5]);
    assert.equal(calls, 16);
  });
});

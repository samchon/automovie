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
    // The last x bit is signed in bitwise operations. A trilinear field
    // with binary fractions must reproduce its value and gradient exactly.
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
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { invert } from "./invert";
import { multiply } from "./multiply";
import { normalMatrix } from "./normalMatrix";

describe("matrix4 invert and normalMatrix", () => {
  test("inverts a general affine 4x4 matrix and computes its 3x3 normal matrix without map/every closures", () => {
    const m: number[] = [
      2, 0.5, 0, 0,
      -0.25, 3, 0.5, 0,
      0, -0.5, 4, 0,
      1.5, -2, 3.5, 1,
    ];
    const origMap = Array.prototype.map;
    const origEvery = Array.prototype.every;
    let closureCalls: number = 0;
    Array.prototype.map = (function <U>(
      this: unknown[],
      ...args: Parameters<Array<unknown>["map"]>
    ): U[] {
      ++closureCalls;
      return (origMap as (...a: unknown[]) => U[]).apply(this, args);
    }) as typeof Array.prototype.map;
    Array.prototype.every = (function (
      this: unknown[],
      ...args: Parameters<Array<unknown>["every"]>
    ): boolean {
      ++closureCalls;
      return (origEvery as (...a: unknown[]) => boolean).apply(this, args);
    }) as typeof Array.prototype.every;
    let inv: number[] | null;
    let norm: number[] | null;
    try {
      inv = invert(m);
      norm = normalMatrix(m);
    } finally {
      Array.prototype.map = origMap;
      Array.prototype.every = origEvery;
    }
    assert.equal(closureCalls, 0);
    assert.ok(inv !== null);
    assert.ok(norm !== null);
    const prod: number[] = multiply(m, inv);
    for (let col: number = 0; col < 4; ++col) {
      for (let row: number = 0; row < 4; ++row) {
        const expected: number = row === col ? 1 : 0;
        assert.ok(Math.abs(prod[col * 4 + row]! - expected) <= 1e-14);
      }
    }
    // normalMatrix is (A^-1)^T in row-major order, matching the upper-left 3x3 of inv^T.
    for (let row: number = 0; row < 3; ++row) {
      for (let col: number = 0; col < 3; ++col) {
        assert.ok(Math.abs(norm[row * 3 + col]! - inv[row * 4 + col]!) <= 1e-14);
      }
    }
    // Singular and overflowing matrices return null.
    assert.equal(invert(new Array<number>(16).fill(0)), null);
    assert.equal(normalMatrix(new Array<number>(16).fill(0)), null);
    const huge: number[] = [
      1e200, 0, 0, 0,
      0, 1e200, 0, 0,
      0, 0, 1e200, 0,
      0, 0, 0, 1,
    ];
    assert.equal(invert(huge), null);
    assert.equal(normalMatrix(huge), null);
  });
});

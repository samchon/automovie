import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";
import { outlineLength } from "./outlineLength";

describe("outlineLength", (): void => {
  test("computes exact circular arc lengths for forward, reversed, zero and full turns", (): void => {
    const radius: number = 2.5;
    for (const [from, to, expected] of [
      [0, 90, radius * (Math.PI / 2) + Math.SQRT2 * radius],
      [90, 0, radius * (Math.PI / 2) + Math.SQRT2 * radius],
      [0, 180, radius * Math.PI + 2 * radius],
      [0, 360, 2 * Math.PI * radius],
      [45, 45, 0],
    ] as const) {
      const length: number = outlineLength([
        { center: { x: 1, y: -2 }, radii: { x: radius, y: radius }, from, to },
      ]);
      assert.ok(Math.abs(length - expected) <= 1e-12, `(${from}..${to}): ${length} vs ${expected}`);
    }
  });

  test("matches complete elliptic integral for full and quarter elliptic arcs", (): void => {
    const a: number = 3;
    const b: number = 2;
    const fullExpected: number = 4 * a * secondKind(1 - (b / a) ** 2);
    const fullGot: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: a, y: b }, from: 0, to: 360 },
    ]);
    assert.ok(Math.abs(fullGot - fullExpected) <= 1e-12);

    const quarterGot: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: a, y: b }, from: 0, to: 90 },
      { x: 0, y: 0 },
    ]);
    const quarterExpected: number = fullExpected / 4 + a + b;
    assert.ok(Math.abs(quarterGot - quarterExpected) <= 1e-10);
  });

  test("computes finite circular arc length at large radii without intermediate degree-product overflow", (): void => {
    const radius: number = 1e306;
    const got: number = outlineLength([
      { center: { x: 0, y: 0 }, radii: { x: radius, y: radius }, from: 0, to: 180 },
    ]);
    const expected: number = radius * Math.PI + 2 * radius;
    assert.ok(got < Infinity, `expected finite length, got ${got}`);
    assert.ok(Math.abs(got - expected) <= 1e-12 * expected, `${got} vs ${expected}`);
  });
});

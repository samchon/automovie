import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IRouteBorder } from "./IRouteBorder";
import type { IRouteGround } from "./IRouteGround";
import type { IRoutePiece } from "./IRoutePiece";
import { crossRouteBorders } from "./crossRouteBorders";

const line = (x: number, z: number, dx: number, dz: number): IRouteBorder => ({ x, z, dx, dz, radius: 0, rim: 1e-12 });
const circle = (x: number, z: number, radius: number): IRouteBorder => ({ x, z, dx: 0, dz: 0, radius, rim: 1e-12 });

/** The shares at which one contact at the origin, heading to +Z, crosses a border. */
function shares(piece: IRoutePiece, border: IRouteBorder): readonly number[] {
  const ground: IRouteGround = {
    foot: () => null, gap: () => null, onward: () => null, even: () => true, borders: () => [border],
  };
  return crossRouteBorders(ground, { x: 0, z: 0, heading: 0 }, piece,
    [{ x: 0, z: 0, height: 0, slopeX: 0, slopeZ: 0, ground: 0 }], 0.01);
}

/** Assert that each expected share is read just before and just after. */
function both(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, 2 * expected.length, actual.join(", "));
  for (const [i, share] of expected.entries()) {
    const before = actual[2 * i]!, after = actual[2 * i + 1]!;
    assert.ok(before < share && share < after && after - before <= 1e-9, `${before} ${share} ${after}`);
  }
}

describe("crossRouteBorders", () => {
  const ahead: IRoutePiece = { course: 0, length: 4, turn: 0 };
  // A quarter of a circle of 2 m about (2, 0): x = 2 - 2 cos t, z = 2 sin t.
  const curve: IRoutePiece = { course: 0, length: Math.PI, turn: Math.PI / 2 };

  it("reads both sides of the borders that a line crosses", () => {
    both(shares(ahead, line(-1, 1, 2, 0)), [0.25]);
    both(shares(ahead, line(-1, 1, 2, 2)), [0.5]);
    // The circle spans z from 1 to 3.
    both(shares(ahead, circle(0, 2, 1)), [0.25, 0.75]);
  });

  it("reads both sides of the borders that a curve crosses", () => {
    // x = 1 at t = 60 degrees of 90.
    both(shares(curve, line(1, -5, 0, 10)), [2 / 3]);
    // The chord 4 sin(t / 2) is 1.
    both(shares(curve, circle(0, 0, 1)), [2 * Math.asin(0.25) / (Math.PI / 2)]);
    // The other way round: x = 2 cos t - 2.
    both(shares({ ...curve, turn: -Math.PI / 2 }, line(-1, -5, 0, 10)), [2 / 3]);
  });

  it("passes by borders beside its way or beyond its end", () => {
    assert.deepEqual(shares(ahead, line(1, 1, 2, 0)), []);
    assert.deepEqual(shares(ahead, line(-1, 5, 2, 0)), []);
    assert.deepEqual(shares(ahead, line(0, -1, 0, 9)), []);
    assert.deepEqual(shares(ahead, circle(3, 2, 1)), []);
    assert.deepEqual(shares(curve, line(-5, -1, 10, 0)), []);
  });
});

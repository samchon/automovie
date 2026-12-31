import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compareScatterGaps } from "./compareScatterGaps";

type Pair = readonly [IAutoMovieVector3, IAutoMovieVector3];

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function at(x: number, y: number = 0, z: number = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function squared([a, b]: Pair): number {
  return (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
}

/** The squared length in whole numbers, where `2 ** shift` makes every coordinate whole. */
function exactly([a, b]: Pair, shift: number): bigint {
  const whole = (value: number): bigint => BigInt(value * 2 ** shift);
  return (["x", "y", "z"] as const).reduce(
    (sum, axis) => sum + (whole(a[axis]) - whole(b[axis])) ** 2n, 0n,
  );
}

/** The sign that is given, with the number of coordinates that were read for it. */
function compare(left: Pair, right: Pair): readonly [sign: number, reads: number] {
  let reads: number = 0;
  const watch = (point: IAutoMovieVector3): IAutoMovieVector3 => ({
    get x() { ++reads; return point.x; },
    get y() { ++reads; return point.y; },
    get z() { ++reads; return point.z; },
  });
  const sign: number = Math.sign(compareScatterGaps(
    watch(left[0]), watch(left[1]), squared(left), watch(right[0]), watch(right[1]), squared(right),
  ));
  return [sign, reads];
}

describe("compareScatterGaps", () => {
  test("has the sign of whole numbers where the rounded squares cannot tell", () => {
    for (const [name, left, right, shift] of [
      ["an exact tie", [ORIGIN, at(3, 4)], [ORIGIN, at(5)], 0],
      ["decimals about one", [ORIGIN, at(0.6, 0.8)], [ORIGIN, at(1)], 60],
      ["one step more", [ORIGIN, at(1 + Number.EPSILON)], [ORIGIN, at(1)], 60],
      ["one step less", [ORIGIN, at(1 - Number.EPSILON / 2)], [ORIGIN, at(1)], 60],
      ["a share below the last digit", [ORIGIN, at(1, 2 ** -40)], [ORIGIN, at(1)], 60],
      ["squares past the largest number", [ORIGIN, at(2 ** 600, 2 ** 560)], [ORIGIN, at(2 ** 600)], -500],
      ["squares below the least number", [ORIGIN, at(2 ** -600)], [ORIGIN, at(2 ** -600, 0, 2 ** -640)], 660],
    ] as readonly (readonly [string, Pair, Pair, number])[]) {
      const difference: bigint = exactly(left, shift) - exactly(right, shift);
      const sign: number = difference < 0n ? -1 : difference > 0n ? 1 : 0;
      const [found, reads] = compare(left, right);
      assert.equal(found, sign, name);
      // Swapped sides turn the sign.
      assert.equal(compare(right, left)[0] + sign, 0, name);
      // All twelve coordinates decide it.
      assert.equal(reads, 12, name);
    }
  });

  test("orders the points of a circle that rounding puts on it", () => {
    const GRID: number = 2 ** 50;
    let exact: number = 0;
    for (let i: number = 1; i <= 200; ++i) {
      const place = (angle: number): IAutoMovieVector3 =>
        at(Math.round(Math.cos(angle) * GRID) / GRID, Math.round(Math.sin(angle) * GRID) / GRID);
      const [left, right]: readonly [Pair, Pair] = [[ORIGIN, place(i)], [ORIGIN, place(i + 0.5)]];
      const difference: bigint = exactly(left, 50) - exactly(right, 50);
      const [found, reads] = compare(left, right);
      assert.equal(found, difference < 0n ? -1 : difference > 0n ? 1 : 0, `${i}`);
      if (reads > 0) ++exact;
    }
    // Rounding alone leaves most of these pairs open.
    assert.ok(exact > 100, `${exact} of 200`);
  });

  test("reads no coordinate where the rounded squares are apart", () => {
    for (const [left, right, sign] of [[1, 1.0001, -1], [2, 1, 1], [1e-3, 1e3, -1]] as const)
      assert.deepEqual(compare([ORIGIN, at(left)], [ORIGIN, at(0, right)]), [sign, 0]);
  });
});

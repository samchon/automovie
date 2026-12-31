import type { AutoMovieVector2Tuple } from "@automovie/interface";
import { nclose, ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { makeRng } from "../test/engine/makeRng";
import { flattenQuadratic } from "./flattenQuadratic";

/** Squared length of start - 2 control + end, for whole coordinates. */
function squaredBend(
  start: AutoMovieVector2Tuple,
  control: AutoMovieVector2Tuple,
  end: AutoMovieVector2Tuple,
): bigint {
  const [x, y]: bigint[] = [0, 1].map((k: number): bigint =>
    BigInt(start[k]!) - 2n * BigInt(control[k]!) + BigInt(end[k]!));
  return x! * x! + y! * y!;
}

/** Whether n equal intervals keep |D| / (4 n^2) within a whole tolerance. */
function suffices(square: bigint, tolerance: number, n: number): boolean {
  return 16n * BigInt(n) ** 4n * BigInt(tolerance) ** 2n >= square;
}

describe("flattenQuadratic", (): void => {
  test("whole arcs take the least count, and every sample leaves the chord error its room", (): void => {
    const random: () => number = makeRng(0x1f1a7);
    const coordinate = (): number => Math.floor(2001 * random()) - 1000;
    const arcs: [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple, number][] = [];
    for (let i: number = 0; i < 300; ++i)
      arcs.push([[coordinate(), coordinate()], [coordinate(), coordinate()], [coordinate(), coordinate()],
        1 + Math.floor(20 * random())]);
    // Bends that n intervals meet with nothing to spare.
    for (const n of [1, 2, 3, 4, 5, 8])
      for (const tolerance of [1, 2, 3]) arcs.push([[4 * n * n * tolerance, 0], [0, 0], [0, 0], tolerance]);

    let taken: number = 0;
    let halved: number = 0;
    for (const [start, control, end, tolerance] of arcs) {
      const square: bigint = squaredBend(start, control, end);
      let least: number = 1;
      while (!suffices(square, tolerance, least)) ++least;
      let halving: number = 1;
      while (!suffices(square, tolerance, halving)) halving *= 2;
      const points: AutoMovieVector2Tuple[] = flattenQuadratic(start, control, end, tolerance);
      const count: number = points.length - 1;
      const exact: boolean =
        16n * BigInt(least) ** 4n * BigInt(tolerance) ** 2n === square;
      // Only a bend that leaves no room for rounding may need one chord more.
      assert.ok(count === least || (exact && count === least + 1), `${count} against ${least}`);
      assert.deepEqual(points[0], start);
      assert.deepEqual(points[count], end);
      taken += count;
      halved += halving;

      // On a grid of 2^-70 every binary64 sample here is whole.
      const unit: bigint = 1n << 70n;
      const n: bigint = BigInt(count);
      for (let i: bigint = 1n; i < n; ++i) {
        let error: bigint = 0n;
        for (const k of [0, 1] as const) {
          const wanted: bigint = (n - i) * (n - i) * BigInt(start[k]) +
            2n * i * (n - i) * BigInt(control[k]) + i * i * BigInt(end[k]);
          const off: bigint = BigInt(points[Number(i)]![k] * 2 ** 70) * n * n - wanted * unit;
          error += off < 0n ? -off : off;
        }
        // tolerance - error >= |D| / (4 n^2), times 4 n^2 on the grid.
        const room: bigint = 4n * n * n * BigInt(tolerance) * unit - 4n * error;
        assert.ok(room >= 0n && room * room >= square * unit * unit);
      }
    }
    assert.ok(taken < halved, `${taken} chords against ${halved} from halving`);
  });

  test("a bend one spacing past a threshold takes another chord", (): void => {
    const chords = (bend: number): number =>
      flattenQuadratic([bend, 0], [0, 0], [0, 0], 1).length - 1;
    assert.equal(chords(16 - 2 ** -49), 2);
    assert.equal(chords(16), 2);
    assert.equal(chords(16 + 2 ** -48), 3);
  });

  test("a sample that rounding moves takes another chord when the bend uses the tolerance up", (): void => {
    const far: number = 2 ** 53;
    const chords = (bend: number, tolerance: number): number =>
      flattenQuadratic([far + bend, 0], [far, 0], [far, 0], tolerance).length - 1;
    // The middle lies at far + 1024, which is a double, or at far + 1025, which is none.
    assert.equal(chords(4096, 256), 2);
    assert.equal(chords(4100, 256.25), 3);
  });

  test("coordinates at the top of the range keep their count and samples", (): void => {
    const top: number = 2 ** 1023;
    // |D| = 2^1025 needs n^2 >= 8, and x(t) = (1 - 2t)^2 top.
    const points: AutoMovieVector2Tuple[] = flattenQuadratic([top, 0], [-top, 0], [top, 0], 2 ** 1020);
    assert.equal(points.length, 4);
    for (const at of [1, 2]) {
      assert.ok(nclose(points[at]![0] / top, 1 / 9, ulps(1 / 9, 2)));
      assert.equal(points[at]![1], 0);
    }
  });

  test("a count past the longest array and a control past the range are refused", (): void => {
    assert.throws(() => flattenQuadratic([1, 0], [0, 0], [0, 0], 2 ** -66),
      { name: "RangeError", message: /more points than an array can hold/ });
    assert.throws(() => flattenQuadratic([0, 0], [Infinity, 0], [1, 0], 1),
      { name: "RangeError", message: /exceeds binary64 range/ });
  });
});

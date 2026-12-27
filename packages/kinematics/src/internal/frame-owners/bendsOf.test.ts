import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { secondsWithin } from "../schedule-setting/secondsWithin";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { relateBodies } from "../test/relateBodies";
import { bendsOf } from "./bendsOf";

test("a mass sees each repeated turn after the first pass and skips its own led root", () => {
  for (const count of [5, 4096, 8192]) {
    const { staging } = relateBodies({ bodies: [{ rig: GROUND_RIG }], end: count, relations: [] });
    let reads: number = 0;
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3,
      times: new Proxy(Float64Array.of(0, 0.5, 1), {
        get(target, key) {
          if (key !== "length") ++reads;
          return Reflect.get(target, key, target);
        },
      }),
      coefficients: Float64Array.of(
        0, 0, 12, -16, 0, 0, 0, 0, 0, 0, 0, 0,
        1, 0, -12, 16, 0, 0, 0, 0, 0, 0, 0, 0,
      ),
      repeats: { count, rise: new Float64Array(3) },
    };
    const piece: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval: { start: 0, end: count }, place, attitude: null,
      coordinates: [], still: new Float64Array(0),
    };
    const window = { start: count - 4, end: count };
    const read = (bodies: readonly number[], led: number | null) =>
      secondsWithin(window, bendsOf(staging, [piece], bodies, led, window));
    assert.deepEqual(read([], null), [window.start, count]);
    assert.deepEqual(read([0], 0), [window.start, count]);
    assert.equal(reads, 0);
    assert.deepEqual(read([0], null), Array.from({ length: 9 }, (_, i) => window.start + i / 2));
    assert.ok(reads <= 3 * Math.ceil(Math.log2(count)) + 80, String(reads));
    if (count === 5)
      assert.deepEqual(secondsWithin(piece.interval, bendsOf(staging, [piece], [0])),
        Array.from({ length: 11 }, (_, i) => i / 2));
  }
});

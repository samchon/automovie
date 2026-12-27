import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanTouchKeys } from "./readHumanTouchKeys";

test("the right key at contact is distinct from a left limit, a spanning piece and a follower", () => {
  const curves: IAutoMovieStagedCurve[] = [
    {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
      // The left limit at one second is 12. The right piece starts at 20.
      coefficients: Float64Array.of(10, 2, 0, 0, 20, 0, 0, 0),
    },
    { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 1, 0, 0) },
    { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(1, 1, 0, 0) },
  ];
  const body = { coordinates: Int32Array.of(0, -1, 0, 1, 2, 0), still: Float64Array.of(0, 7, 0, 0, 0, 0) };
  const played = [30, 7, 12, 1, 2, 20];
  const followers = new Set([0]);
  const report = readHumanTouchKeys(body, curves, 1, played, followers, [1, 3, 5]);
  assert.equal(report.fixed, 1);
  assert.equal(report.keys, 2);
  assert.deepEqual(report.missing, [3, 4]);
  assert.equal(report.different, 1);
  assert.deepEqual(report.first, { coordinate: 2, curve: 0, stored: 20, played: 12 });
  assert.deepEqual(report.drivers, [[1, 7, 7], [3, null, 1], [5, 20, 20]]);
  played[2] = 20;
  assert.equal(readHumanTouchKeys(body, curves, 1, played, followers, []).first, null);
});

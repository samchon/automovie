import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimingTrack } from "./ITimingTrack";
import { timingCells } from "./timingCells";

test("a track knot at which Newton steps only crawl still cuts the cell there", (): void => {
  // The law L(t) = 1e-23 t + t^3 passes the knot at L(1e-7). It is almost flat at 0, so
  // the first Newton step leaves the cell and the next ones shrink by only a third.
  const root = 1e-7;
  const knot = root * root * root + 1e-23 * root;
  const track: ITimingTrack = {
    index: 0,
    along: true,
    knots: Float64Array.of(0, knot, 2),
    cubics: new Float64Array(8),
    squares: Float64Array.of(1, 1),
    speed: 1,
    gain: 1,
    braking: 1,
    jerk: Infinity,
  };
  const cells = timingCells({ times: [0, 1], coefficients: [0, 1e-23, 0, 1] }, track);
  assert.deepEqual(cells.map(({ part }) => part), [0, 1]);
  assert.equal(cells[0]!.from, 0);
  assert.ok(Math.abs(cells[0]!.to - root) <= 1e-9, `cut at ${cells[0]!.to}`);
  assert.equal(cells[1]!.from, cells[0]!.to);
  assert.equal(cells[1]!.to, 1);
});

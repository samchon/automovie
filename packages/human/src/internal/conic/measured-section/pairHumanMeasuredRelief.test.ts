import { AutoMovieGeometryLoftRelief } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type { IAutoMovieLoftRelief } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pairHumanMeasuredRelief } from "./pairHumanMeasuredRelief";

test("changing a flank window carries its reflected height and reverses only its phase derivative", (): void => {
  // Two unequal bumps at different heights prevent both a row reversal
  // and a symmetric grid from hiding a phase error.
  const heights: number[] = new Array<number>(8 * 9).fill(0);
  heights[3 * 9 + 3] = 2;
  heights[4 * 9 + 5] = 5;
  for (const start of [0.2, 1.3]) {
    const [left, right]: [IAutoMovieLoftRelief, IAutoMovieLoftRelief] =
      pairHumanMeasuredRelief({
        name: "flank",
        stations: { start: 0, end: 50 },
        phases: { start, end: start + 1 },
        axis: [0, 0, 1],
        turn: [1, 0, 0],
        rows: 8,
        columns: 9,
        heights,
      }, { name: "opposite", axis: [0, 0, -1], turn: [-1, 0, 0] });
    for (const s of [15, 28]) {
      const t: number = start + 0.3;
      const [h, ds, dt] = AutoMovieGeometryLoftRelief.height(left, s, t);
      const [other, along, across] = AutoMovieGeometryLoftRelief.height(right, s, -t);
      assert.ok(h > 0 && ds !== 0 && dt !== 0);
      assert.ok(nclose(other, h, 1e-12));
      assert.ok(nclose(along, ds, 1e-12));
      assert.ok(nclose(across, -dt, 1e-12));
      const [a] = AutoMovieGeometryLoftRelief.direction(left, t);
      const [b] = AutoMovieGeometryLoftRelief.direction(right, -t);
      assert.ok(nclose(a[0], b[0], 1e-12));
      assert.ok(nclose(a[2], -b[2], 1e-12));
    }
    assert.throws(() => pairHumanMeasuredRelief(
      { ...left, phases: { start: NaN, end: 1 } },
      { name: "invalid", axis: [0, 0, -1], turn: [-1, 0, 0] },
    ), RangeError);
  }
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConicFieldJet } from "./AutoMovieGeometryConicFieldJet";

describe("AutoMovieGeometryConicFieldJet", (): void => {
  test("fromStation lifts station value and partials with zero phase derivatives across scales and signs", (): void => {
    for (const [v, ds, dss] of [
      [0, 0, 0],
      [1.5, -0.25, 0.75],
      [-1e-4, 2e-3, -5e-2],
      [1e5, -3e4, 7e3],
    ] as const) {
      const jet = AutoMovieGeometryConicFieldJet.fromStation([v, ds, dss]);
      assert.deepEqual(jet, [v, ds, 0, dss, 0, 0]);
    }
    // Nonfinite inputs propagate per IEEE contract without silent clamping.
    const nanJet = AutoMovieGeometryConicFieldJet.fromStation([Number.NaN, Infinity, -Infinity]);
    assert.ok(Number.isNaN(nanJet[0]));
    assert.equal(nanJet[1], Infinity);
    assert.equal(nanJet[2], 0);
    assert.equal(nanJet[3], -Infinity);
  });
});

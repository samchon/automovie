import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { layTrack } from "./layTrack";
import { levelTracks } from "./levelTracks";
import { prepareUnitStep } from "./prepareUnitStep";

test.each([Infinity, 40])("every way passes its target at its speed where the acceleration may be %d", (acceleration) => {
  const step = prepareUnitStep(0.5);
  const ways = levelTracks({
    name: "slide", kind: "scalar", start: 0, value: Float64Array.of(0), rate: Float64Array.of(0), over: [], tolerance: 1e-3,
    targets: [{
      number: 0, second: 1, value: Float64Array.of(1), rate: Float64Array.of(1),
      time: { begin: 0, peak: step.peak, share: null, stop: null }, step, through: [], bows: false, beside: [],
    }],
  }, { speed: Infinity, acceleration, least: 0, most: 1 });
  assert.ok(ways.length > 0);
  for (const [index, way] of ways.entries()) {
    const findings: StagedFinding[] = [];
    const { curve } = layTrack(way, new Set(), findings);
    assert.deepEqual(findings, []);
    assert.ok(curve);
    // The curve begins at rest, and it passes the target from the left as it was asked.
    const read = (second: number, order: number): number => evaluateStagedCurve(curve, second, order)[0]!;
    const near = 1 - 1e-9;
    const told: string = `way ${index}: ${read(0, 0)}, ${read(near, 0)} at ${read(near, 1)}`;
    assert.ok(Math.abs(read(0, 0)) <= 1e-9 && Math.abs(read(near, 0) - 1) <= 1e-6 && Math.abs(read(near, 1) - 1) <= 1e-6, told);
  }
});

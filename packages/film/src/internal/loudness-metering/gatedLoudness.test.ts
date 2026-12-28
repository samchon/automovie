import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { gatedLoudness } from "./gatedLoudness";

// BS.1770-5 section 2.8: L = -0.691 + 10 log10(mean energy), gated at -70 LUFS
// and then 10 LU below the absolutely gated loudness.
describe("gatedLoudness", (): void => {
  test("reads unit energy as -0.691 LUFS", (): void => {
    assert.equal(gatedLoudness([1, 1]), -0.691);
  });

  test("drops blocks below the absolute gate and returns null when none passes", (): void => {
    assert.equal(gatedLoudness([]), null);
    assert.equal(gatedLoudness([0, 1e-8]), null);
    assert.equal(gatedLoudness([1, 0, 1e-8]), -0.691);
  });

  test("drops blocks more than 10 LU below the gated mean", (): void => {
    // Mean of [1, 1, 1, 0.001] is 0.75025, about -1.94 LUFS; 0.001 sits at -30.691.
    assert.equal(gatedLoudness([1, 1, 1, 0.001]), -0.691);
    // 0.2 sits at -7.68 LUFS, inside the relative gate, so it stays in the mean.
    assert.ok(Math.abs(gatedLoudness([1, 0.2])! - (-0.691 + 10 * Math.log10(0.6))) < 1e-12);
  });

  test("energy-domain gating matches BS.1770-5 log-domain gating around both thresholds", (): void => {
    const absEdge: number = 10 ** ((-70 + 0.691) / 10);
    assert.equal(gatedLoudness([absEdge * 0.999999]), null);
    assert.ok(Math.abs(gatedLoudness([absEdge * 1.000001])! - -70) < 1e-4);
    // Relative gate: mean of [1, 0.100001, 0.099999] is ~0.4 -> relative threshold ~0.04, all kept.
    // Mean of [1, 0.099, 0.001] is ~0.3667 -> relative threshold ~0.03667 -> 0.001 dropped.
    const expected: number = -0.691 + 10 * Math.log10((1 + 0.099) / 2);
    assert.ok(Math.abs(gatedLoudness([1, 0.099, 0.001])! - expected) < 1e-12);
  });
});

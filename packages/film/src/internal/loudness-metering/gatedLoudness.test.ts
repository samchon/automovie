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

  test("skips the second pass when every admitted block clears the relative gate (#8656)", (): void => {
    for (const count of [1000, 2000]) {
      let elementReads: number = 0;
      const backing: number[] = Array.from(
        { length: count },
        (_, i): number => 0.4 + 0.6 * ((i % 7) / 6),
      );
      const tracked: readonly number[] = new Proxy(backing, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) {
            ++elementReads;
          }
          return Reflect.get(target, prop, receiver);
        },
      });
      const fast: number | null = gatedLoudness(tracked);
      // Every admitted block clears the -10 LU relative gate -> single pass over input.
      assert.equal(elementReads, count);
      const mean: number =
        backing.reduce((a, b) => a + b, 0) / backing.length;
      const reference: number = -0.691 + 10 * Math.log10(mean);
      assert.ok(fast !== null && Math.abs(fast - reference) < 1e-12);
    }

    // Control with quiet blocks below relative gate still runs exact 2-pass gating.
    const mixed: number[] = [1, 1, 1, 0.001, 0.002, 1];
    assert.equal(gatedLoudness(mixed), -0.691);
  });
});

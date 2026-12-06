import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});

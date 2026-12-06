import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softenTwoBoneDistance } from "./softenTwoBoneDistance";

// f(d) = onset + r − r·81/((d − onset)/r + 3)⁴.
describe("softenTwoBoneDistance", () => {
  test("starts at the onset", () => {
    assert.equal(softenTwoBoneDistance(0.8, 0.8, 0.2), 0.8);
  });

  test("matches the closed form one remainder past the onset", () => {
    // (1 + 3)⁴ = 256, so f = 0.8 + 0.2 − 0.2·81/256.
    assert.ok(
      Math.abs(softenTwoBoneDistance(1, 0.8, 0.2) - (1 - (0.2 * 81) / 256)) <=
        1e-15,
    );
  });

  test("rises monotonically and stays below onset plus remainder", () => {
    let previous: number = softenTwoBoneDistance(0.8, 0.8, 0.2);
    for (let d: number = 0.85; d < 10; d += 0.05) {
      const next: number = softenTwoBoneDistance(d, 0.8, 0.2);
      assert.ok(next > previous);
      assert.ok(next < 1);
      previous = next;
    }
  });
});

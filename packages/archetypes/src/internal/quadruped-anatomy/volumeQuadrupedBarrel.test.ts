import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { volumeQuadrupedBarrel } from "./volumeQuadrupedBarrel";

describe("volumeQuadrupedBarrel", (): void => {
  test("is a round capsule's π r² L + 4/3 π r³", (): void => {
    assert.ok(Math.abs(volumeQuadrupedBarrel({ halfWidth: 0.5, halfDepth: 0.5 }, 2) - (Math.PI * 0.5 + Math.PI / 6)) < 1e-15);
  });

  test("is an ellipsoid's 4/3 π a b c with no cylinder", (): void => {
    // The ends' axial semi-axis is the half-depth.
    assert.ok(Math.abs(volumeQuadrupedBarrel({ halfWidth: 0.3, halfDepth: 0.4 }, 0) - (4 / 3) * Math.PI * 0.3 * 0.4 * 0.4) < 1e-15);
  });
});

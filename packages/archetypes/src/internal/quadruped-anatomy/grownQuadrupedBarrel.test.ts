import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { grownQuadrupedBarrel } from "./grownQuadrupedBarrel";

describe("grownQuadrupedBarrel", (): void => {
  test("adds the growth to both semi-axes and leaves the source untouched", (): void => {
    const section = { halfWidth: 0.25, halfDepth: 0.375 };
    assert.deepEqual(grownQuadrupedBarrel(section, 0.125), { halfWidth: 0.375, halfDepth: 0.5 });
    assert.deepEqual(section, { halfWidth: 0.25, halfDepth: 0.375 });
  });

  test("shrinks under a negative growth", (): void => {
    assert.deepEqual(grownQuadrupedBarrel({ halfWidth: 0.25, halfDepth: 0.375 }, -0.125), { halfWidth: 0.125, halfDepth: 0.25 });
  });
});

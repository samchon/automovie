import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { arcQuadrupedBarrel } from "./arcQuadrupedBarrel";
import { sweepQuadrupedBarrel } from "./sweepQuadrupedBarrel";

describe("sweepQuadrupedBarrel", (): void => {
  test("is the length over the radius on a circle", (): void => {
    const section = { halfWidth: 0.4, halfDepth: 0.4 };
    for (const length of [0, 0.1, 0.4 * Math.PI])
      assert.ok(Math.abs(sweepQuadrupedBarrel(section, length) - length / 0.4) < 1e-14);
  });

  test("inverts the arc down an oval flank", (): void => {
    const section = { halfWidth: 0.31, halfDepth: 0.37 };
    const half: number = arcQuadrupedBarrel(section, Math.PI);
    for (const share of [0.05, 0.25, 0.5, 0.75, 1]) {
      const length: number = share * half;
      assert.ok(Math.abs(arcQuadrupedBarrel(section, sweepQuadrupedBarrel(section, length)) - length) < 1e-12);
    }
  });
});

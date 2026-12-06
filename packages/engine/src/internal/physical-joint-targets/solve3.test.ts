import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { solve3 } from "./solve3";

describe("solve3", () => {
  it("solves a regular system by Cramer's rule", () => {
    // x = 1, y = 2, z = 3 satisfies all three rows.
    const x = solve3(
      [
        [2, 1, 0],
        [0, 1, 1],
        [1, 0, 3],
      ],
      { x: 4, y: 5, z: 10 },
    )!;
    for (const [actual, expected] of [[x.x, 1], [x.y, 2], [x.z, 3]] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-14, `${actual} vs ${expected}`);
  });

  it("returns nothing for a singular system", () => {
    assert.equal(solve3([[1, 2, 3], [2, 4, 6], [0, 0, 1]], { x: 1, y: 2, z: 3 }), undefined);
  });
});

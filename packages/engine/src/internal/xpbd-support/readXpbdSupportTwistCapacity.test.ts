import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readXpbdSupportTwistCapacity } from "./readXpbdSupportTwistCapacity";

describe("readXpbdSupportTwistCapacity", () => {
  const tangents = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];

  test("sums each lever's tangent reach weighted by its pressing normal impulse", () => {
    const levers = [
      { x: 0.1, y: 0, z: -0.2 },
      { x: -0.3, y: 0.5, z: 0 },
    ];
    assert.ok(Math.abs(readXpbdSupportTwistCapacity(levers, tangents, [2, 1]) - (0.3 * 2 + 0.3 * 1)) < 1e-12);
  });

  test("ignores a pulling or missing normal impulse", () => {
    const levers = [
      { x: 1, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
    ];
    assert.equal(readXpbdSupportTwistCapacity(levers, tangents, [-1]), 0);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareAirborneOwnedInstant } from "./prepareAirborneOwnedInstant";

describe("prepareAirborneOwnedInstant", (): void => {
  test("computes an SPD inertia factor, preserves relative momentum, and returns fresh principal frames", (): void => {
    const matrix = [
      [2, 0, 0],
      [0, 5, 0],
      [0, 0, 8],
    ];
    const relative = { x: 0.1, y: -0.2, z: 0.3 };
    const instant = prepareAirborneOwnedInstant(matrix, relative);

    assert.ok(instant.factor !== undefined);
    assert.equal(instant.relative, relative);

    const first = instant.inertia;
    const second = instant.inertia;
    assert.notEqual(first, second);
    const sortedMoments = [first.moments.x, first.moments.y, first.moments.z].sort((a, b) => a - b);
    assert.ok(Math.abs(sortedMoments[0]! - 2) <= 1e-12);
    assert.ok(Math.abs(sortedMoments[1]! - 5) <= 1e-12);
    assert.ok(Math.abs(sortedMoments[2]! - 8) <= 1e-12);
  });

  test("maps an explicit null factor to undefined for non-SPD or unfactored tensors", (): void => {
    const singular = prepareAirborneOwnedInstant(
      [
        [0, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      { x: 0, y: 0, z: 0 },
      null,
    );
    assert.equal(singular.factor, undefined);
  });
});

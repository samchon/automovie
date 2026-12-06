import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalBalanceMagnitudeRows } from "./physicalBalanceMagnitudeRows";

describe("physicalBalanceMagnitudeRows", () => {
  const transform: [[number, number], [number, number]] = [
    [1, 2],
    [3, 4],
  ];

  test("bounds the total feedback through the transform on both sides of each axis", () => {
    assert.deepEqual(physicalBalanceMagnitudeRows({ transform, x: -0.2, y: 0.3 }), [
      { a: [1, 2, 1, 2], b: 0.2 },
      { a: [3, 4, 3, 4], b: 0.3 },
      { a: [-1, -2, -1, -2], b: 0.2 },
      { a: [-3, -4, -3, -4], b: 0.3 },
    ]);
  });

  test("leaves out an unbounded axis's rows", () => {
    assert.deepEqual(physicalBalanceMagnitudeRows({ transform, x: Infinity, y: 0.3 }), [
      { a: [3, 4, 3, 4], b: 0.3 },
      { a: [-3, -4, -3, -4], b: 0.3 },
    ]);
  });

  test("adds no rows when both axes are unbounded", () => {
    assert.deepEqual(
      physicalBalanceMagnitudeRows({ transform, x: -Infinity, y: Infinity }),
      [],
    );
  });
});

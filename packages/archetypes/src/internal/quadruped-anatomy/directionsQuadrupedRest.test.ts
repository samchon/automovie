import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { directionsQuadrupedRest } from "./directionsQuadrupedRest";

describe("directionsQuadrupedRest", (): void => {
  test("converts degrees to radians, d π / 180", (): void => {
    for (const [third, fourth, expected] of [
      [180, 0, [Math.PI, 0]],
      [-90, 45, [-Math.PI / 2, Math.PI / 4]],
      [30, -60, [Math.PI / 6, -Math.PI / 3]],
    ] as const) {
      const [a, b] = directionsQuadrupedRest({
        thirdDegrees: third,
        fourthDegrees: fourth,
      });
      assert.ok(Math.abs(a - expected[0]) < 1e-15);
      assert.ok(Math.abs(b - expected[1]) < 1e-15);
    }
  });

  test("admits a third bar through a half turn and a fourth short of horizontal", (): void => {
    assert.doesNotThrow(
      (): unknown =>
        directionsQuadrupedRest({ thirdDegrees: -180, fourthDegrees: 89.999 }),
    );
    for (const [thirdDegrees, fourthDegrees] of [
      [180.001, 0],
      [0, 90],
      [0, -90],
    ] as const)
      assert.throws(
        (): unknown =>
          directionsQuadrupedRest({ thirdDegrees, fourthDegrees }),
        RangeError,
      );
  });
});

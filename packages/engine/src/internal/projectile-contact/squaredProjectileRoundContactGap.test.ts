import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction as f } from "../exact-polynomials/motionKeyFraction";
import { squaredProjectileRoundContactGap } from "./squaredProjectileRoundContactGap";

describe("squaredProjectileRoundContactGap", () => {
  test("expands |p + v t + a t^2|^2 - r into quartic coefficients", () => {
    // p = (1, 0, 0), v = (0, 1, 0), a = (1, 0, 0), r = 1/4:
    // |(1 + t^2, t, 0)|^2 - 1/4 = 3/4 + 3 t^2 + t^4
    assert.deepEqual(
      squaredProjectileRoundContactGap(
        [
          [f(1n), f(0n), f(0n)],
          [f(0n), f(1n), f(0n)],
          [f(1n), f(0n), f(0n)],
        ],
        f(1n, 4n),
      ),
      [f(3n, 4n), f(0n), f(3n), f(0n), f(1n)],
    );
  });

  test("keeps the odd terms of a path whose velocity follows its offset", () => {
    // p = (2, 0, 0), v = (1, 0, 0), a = (0, 0, 1/2), r = 0:
    // (2 + t)^2 + t^4 / 4 = 4 + 4t + t^2 + t^4 / 4
    assert.deepEqual(
      squaredProjectileRoundContactGap(
        [
          [f(2n), f(0n), f(0n)],
          [f(1n), f(0n), f(0n)],
          [f(0n), f(0n), f(1n, 2n)],
        ],
        f(0n),
      ),
      [f(4n), f(4n), f(1n), f(0n), f(1n, 4n)],
    );
  });
});

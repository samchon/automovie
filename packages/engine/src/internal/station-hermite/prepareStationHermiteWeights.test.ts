import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStationHermiteWeights } from "./prepareStationHermiteWeights";

/** Weighted sum of `[f_a, f'_a, f''_a, f''_b, f'_b, f_b]`. */
const apply = (w: readonly number[], ends: readonly number[]): number =>
  w.reduce((sum: number, x: number, i: number): number => sum + x * ends[i]!, 0);

const near = (actual: number, expected: number): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);

describe("prepareStationHermiteWeights", () => {
  test("reproduces s^3 and its derivatives on [0, 2] with the cubic rule", () => {
    // f = s^3: f(0) = f'(0) = 0, f(2) = 8, f'(2) = 12; at s = 1 the value,
    // slope and curvature are 1, 3 and 6.
    const ends: number[] = [0, 0, 0, 0, 12, 8];
    near(apply(prepareStationHermiteWeights(2, 0, false)(0.5), ends), 1);
    near(apply(prepareStationHermiteWeights(2, 1, false)(0.5), ends), 3);
    near(apply(prepareStationHermiteWeights(2, 2, false)(0.5), ends), 6);
  });

  test("puts no weight on curvatures in the cubic rule", () => {
    const w: number[] = prepareStationHermiteWeights(2, 0, false)(0.3);
    assert.equal(w[2], 0);
    assert.equal(w[3], 0);
  });

  test("reproduces s^5 and its derivatives on [0, 2] with the quintic rule", () => {
    // f = s^5: f(2) = 32, f'(2) = 80, f''(2) = 160; at s = 1: 1, 5, 20.
    const ends: number[] = [0, 0, 0, 160, 80, 32];
    near(apply(prepareStationHermiteWeights(2, 0, true)(0.5), ends), 1);
    near(apply(prepareStationHermiteWeights(2, 1, true)(0.5), ends), 5);
    near(apply(prepareStationHermiteWeights(2, 2, true)(0.5), ends), 20);
  });

  test("reproduces (2 - s)^5 from the lower layer's derivatives", () => {
    // f(0) = 32, f'(0) = -80, f''(0) = 160; at s = 1: 1, -5, 20.
    const ends: number[] = [32, -80, 160, 0, 0, 0];
    near(apply(prepareStationHermiteWeights(2, 0, true)(0.5), ends), 1);
    near(apply(prepareStationHermiteWeights(2, 1, true)(0.5), ends), -5);
    near(apply(prepareStationHermiteWeights(2, 2, true)(0.5), ends), 20);
  });

  test("selects the layer values at the interval ends", () => {
    for (const quintic of [false, true]) {
      const weights: (u: number) => number[] = prepareStationHermiteWeights(
        3,
        0,
        quintic,
      );
      weights(0).forEach((x: number, i: number): void => near(x, i === 0 ? 1 : 0));
      weights(1).forEach((x: number, i: number): void => near(x, i === 5 ? 1 : 0));
    }
  });
});

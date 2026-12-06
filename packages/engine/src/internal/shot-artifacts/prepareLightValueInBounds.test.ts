import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLightValueInBounds } from "./prepareLightValueInBounds";

describe("prepareLightValueInBounds", (): void => {
  test("an inclusive lower bound admits both closed ends", (): void => {
    const inBounds: (value: number) => boolean = prepareLightValueInBounds({
      min: 0,
      max: 1,
      inclusiveMin: true,
    });
    assert.deepEqual(
      [-1e-9, -0, 0, 0.5, 1, 1 + 1e-9].map(inBounds),
      [false, true, true, true, true, false],
    );
  });

  test("an exclusive lower bound refuses its end and keeps the upper end closed", (): void => {
    const inBounds: (value: number) => boolean = prepareLightValueInBounds({
      min: 0,
      max: 90,
      inclusiveMin: false,
    });
    assert.deepEqual([0, 1e-9, 90, 90.000001].map(inBounds), [false, true, true, false]);
  });

  test("an unbounded upper end admits every value above the lower bound", (): void => {
    const inBounds: (value: number) => boolean = prepareLightValueInBounds({
      min: 0,
      max: Infinity,
      inclusiveMin: true,
    });
    assert.deepEqual([1e308, Infinity].map(inBounds), [true, true]);
  });
});

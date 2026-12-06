import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileSweepProfile } from "./compileSweepProfile";

describe("compileSweepProfile", () => {
  test("passes through its knots across the spine", () => {
    const profile: (u: number) => number = compileSweepProfile(
      [
        { at: 0, value: 1 },
        { at: 0.5, value: 2 },
        { at: 1, value: 1.5 },
      ],
      "radius",
    );
    assert.deepEqual(
      [profile(0), profile(0.5), profile(1)].map(
        (value: number): number => Math.round(value * 1e12) / 1e12,
      ),
      [1, 2, 1.5],
    );
  });

  test("refuses knots that do not span the spine from 0 to 1", () => {
    for (const knots of [
      [{ at: 0, value: 1 }],
      [
        { at: 0.1, value: 1 },
        { at: 1, value: 1 },
      ],
      [
        { at: 0, value: 1 },
        { at: 0.9, value: 1 },
      ],
    ])
      assert.throws(
        () => compileSweepProfile(knots, "sweep scale"),
        /^Error: sweep scale must span the spine from at 0 to at 1$/,
      );
  });

  test("refuses a nonpositive knot value", () => {
    assert.throws(
      () =>
        compileSweepProfile(
          [
            { at: 0, value: 1 },
            { at: 0.5, value: -1 },
            { at: 1, value: 1 },
          ],
          "station radius",
        ),
      /^Error: station radius values must be positive$/,
    );
  });
});

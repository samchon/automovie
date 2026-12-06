import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { interpolate } from "./interpolate";

describe("interpolate", (): void => {
  // Knots every half second from t = 1.
  const knots: readonly number[] = [0, 0.5, 1, 1.5, 3];
  const at: (t: number) => number = interpolate(knots, 4, 0.5, 1, undefined);

  test("passes through every knot exactly", (): void => {
    knots.forEach((knot: number, i: number): void => assert.equal(at(1 + 0.5 * i), knot));
  });

  test("holds the end knots outside the span", (): void => {
    assert.equal(at(0), 0);
    assert.equal(at(9), 3);
  });

  test("follows evenly spaced knots on a line between interior knots", (): void => {
    // Catmull-Rom tangents equal the line's slope on the second interval.
    for (const s of [0.25, 0.5, 0.75])
      assert.ok(Math.abs(at(1.5 + 0.5 * s) - (0.5 + 0.5 * s)) < 1e-12, `${s}`);
  });

  test("holds a constant run constant", (): void => {
    const flat: (t: number) => number = interpolate([2, 2, 2, 2], 3, 0.25, 0, undefined);
    for (const t of [0.1, 0.3, 0.6]) assert.equal(flat(t), 2);
  });

  test("holds the last knot at every second when the span has no length", (): void => {
    const still: (t: number) => number = interpolate([0.5, 0.75], 1, 0, 2, undefined);
    assert.equal(still(0), 0.75);
    assert.equal(still(5), 0.75);
  });

  test("reads the same place up to the cut when clipped", (): void => {
    const clipped: (t: number) => number = interpolate(knots, 4, 0.5, 1, 2.2);
    for (const t of [1, 1.3, 1.9, 2.2, 2.4]) assert.equal(clipped(t), at(t));
  });
});

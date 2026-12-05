import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicLoftReader } from "./humanConicLoftReader";

describe("humanConicLoftReader", () => {
  test("reads every field at a station by its natural cubic through the knots", () => {
    const read: (s: number) => number[] = humanConicLoftReader({
      knots: [0, 10, 30, 45],
      values: [
        [1, 6, 16, 23.5],
        [-2, -2, -2, -2],
      ],
    });
    // Linear data is its own natural cubic.
    for (const s of [0, 3, 10, 21.5, 45]) {
      const [a, b] = read(s);
      assert.ok(Math.abs(a! - (1 + s / 2)) < 1e-12);
      assert.ok(Math.abs(b! + 2) < 1e-12);
    }
  });

  test("passes the knot values of a curved field", () => {
    const values: number[] = [0, 4, 1, 9];
    const read: (s: number) => number[] = humanConicLoftReader({ knots: [0, 1, 3, 4], values: [values] });
    [0, 1, 3, 4].forEach((s: number, k: number): void => assert.ok(Math.abs(read(s)[0]! - values[k]!) < 1e-12));
  });
});

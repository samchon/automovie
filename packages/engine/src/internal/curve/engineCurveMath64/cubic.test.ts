import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cubic } from "./cubic";

describe("cubic", () => {
  test("interpolates the end controls and reproduces a cubic Bernstein value", () => {
    const span: [number, number, number][] = [
      [0, 0, 0],
      [1, 3, 0],
      [2, 3, 0],
      [3, 0, 8],
    ];
    assert.deepEqual(cubic(span, 0), [0, 0, 0]);
    assert.deepEqual(cubic(span, 1), [3, 0, 8]);
    // B(1/2) = (P0 + 3 P1 + 3 P2 + P3) / 8.
    assert.deepEqual(cubic(span, 0.5), [1.5, 2.25, 1]);
  });

  test("reproduces the identity on evenly spaced collinear controls", () => {
    const line: [number, number, number][] = [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ];
    for (const t of [0.25, 0.5, 0.75]) assert.equal(cubic(line, t)[0], 3 * t);
  });
});

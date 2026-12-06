import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareNearest } from "./prepareNearest";

describe("prepareNearest", () => {
  // Dyadic seconds, so every distance below and the tie are exact.
  const times: number[] = [0, 0.125, 0.375, 0.625];
  const nearest = prepareNearest(times);

  test("reads the index of the nearest time", () => {
    for (const [t, expected] of [
      [0.0625 - 0.015625, 0],
      [0.0625 + 0.015625, 1],
      [0.25 - 0.015625, 1],
      [0.25 + 0.015625, 2],
      [0.5 + 0.015625, 3],
    ] as const)
      assert.equal(nearest(t), expected);
  });

  test("reads the earlier of two equally near times", () => {
    // 0.5 is 0.125 from both 0.375 and 0.625.
    assert.equal(nearest(0.5), 2);
  });

  test("reads each time's own index", () => {
    times.forEach((t: number, k: number): void => assert.equal(nearest(t), k));
  });

  test("clamps times before the first and after the last to the ends", () => {
    assert.equal(nearest(-1), 0);
    assert.equal(nearest(2), 3);
  });
});

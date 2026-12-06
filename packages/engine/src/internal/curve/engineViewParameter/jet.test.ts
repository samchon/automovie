import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { jet } from "./jet";

describe("jet", () => {
  test("is the identity jet without a map", () => {
    assert.deepEqual(jet(undefined, 3), [1, 0]);
  });

  test("differentiates the signed root map", () => {
    // x = sqrt(s - 1): x' = 1 / (2 sqrt 4) = 1/4, x'' = -1 / (4 4^1.5) = -1/32.
    assert.deepEqual(jet({ type: "root", pole: 1, end: "bottom" }, 5), [0.25, -1 / 32]);
    // x = -sqrt(1 - s) at s = -3: x' = 1/4, x'' = +1/32.
    assert.deepEqual(jet({ type: "root", pole: 1, end: "top" }, -3), [0.25, 1 / 32]);
  });

  test("differentiates the angle map", () => {
    // x = 2 asin(sqrt(a / 4)) with a = s, b = 4 - s: x' = 1 / sqrt(ab),
    // x'' = (a - b) / (2 (ab)^1.5). At s = 2: [1/2, 0]; at s = 1: ab = 3.
    const angle = { type: "angle" as const, bottom: 0, top: 4 };
    assert.deepEqual(jet(angle, 2), [0.5, 0]);
    const [first, second] = jet(angle, 1)!;
    assert.equal(first, 1 / Math.sqrt(3));
    assert.equal(second, -2 / (2 * 3 ** 1.5));
  });

  test("is absent at a singular endpoint", () => {
    assert.equal(jet({ type: "root", pole: 1, end: "bottom" }, 1), null);
    assert.equal(jet({ type: "angle", bottom: 0, top: 4 }, 4), null);
  });
});

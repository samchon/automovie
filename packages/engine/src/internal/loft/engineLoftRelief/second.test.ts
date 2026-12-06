import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { second } from "./second";

describe("second", () => {
  test("adds the uniform cubic second-derivative weights at a knot", () => {
    const [i, w, d, e] = second(2, 7);
    assert.equal(i, 2);
    assert.deepEqual(w, [1 / 6, 4 / 6, 1 / 6, 0]);
    assert.deepEqual(d, [-1 / 2, 0, 1 / 2, 0]);
    assert.deepEqual(e, [1, -2, 1, 0]);
  });

  test("keeps second-derivative weights summing to zero mid-span", () => {
    const e: number[] = second(1.25, 7)[3];
    assert.deepEqual(e, [0.75, -1.25, 0.25, 0.25]);
    assert.equal(e.reduce((a: number, b: number): number => a + b, 0), 0);
  });
});

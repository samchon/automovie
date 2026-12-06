import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmKnotSpan } from "./prepareHumanArmKnotSpan";

describe("prepareHumanArmKnotSpan", () => {
  test("scales an inner knot by the mean of its two segments and an end knot by its one", () => {
    const span = prepareHumanArmKnotSpan([0, 0.2, 0.5, 1.1]);
    for (const [k, expected] of [
      [0, 0.2],
      [1, 0.25],
      [2, 0.45],
      [3, 0.6],
    ] as const)
      assert.ok(Math.abs(span(k) - expected) < 1e-12);
  });

  test("scales every knot of an even grid by its step", () => {
    const span = prepareHumanArmKnotSpan([0, 0.5, 1, 1.5]);
    for (const k of [0, 1, 2, 3]) assert.equal(span(k), 0.5);
  });

  test("gives a lone knot no scale", () => {
    assert.equal(prepareHumanArmKnotSpan([0.4])(0), 0);
  });
});

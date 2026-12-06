import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEnteredEquineLateral } from "./prepareEnteredEquineLateral";

describe("prepareEnteredEquineLateral", (): void => {
  const entered = prepareEnteredEquineLateral({ kind: "half-pass", from: 2, to: 6, blend: 1, yaw: -20 });

  test("enters and recovers over the blend by minimum jerk", (): void => {
    assert.equal(entered(2), 0);
    assert.ok(nclose(entered(2.5), 0.5, 1e-12));
    assert.ok(nclose(entered(5.5), 0.5, 1e-12));
    assert.ok(nclose(entered(6), 0, 1e-12));
  });

  test("holds the figure fully between the blends", (): void => {
    for (const t of [3, 4, 5]) assert.equal(entered(t), 1);
  });
});

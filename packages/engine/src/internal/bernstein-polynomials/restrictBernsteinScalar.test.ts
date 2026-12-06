import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { restrictBernsteinScalar } from "./restrictBernsteinScalar";

describe("restrictBernsteinScalar", () => {
  test("restricts t^2 to [0, 1/2] as (t/2)^2", () => {
    assert.deepEqual(restrictBernsteinScalar([0, 0, 1], 0, 0.5), [0, 0, 0.25]);
  });

  test("rejects a reversed interval", () => {
    assert.throws(
      () => restrictBernsteinScalar([0, 1], 0.75, 0.25),
      /A restriction must lie in its original chart/,
    );
  });
});

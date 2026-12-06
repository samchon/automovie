import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { pinnedElasticaCurvature } from "./pinnedElasticaCurvature";

describe("pinnedElasticaCurvature", () => {
  test("is zero for the straight rod", () => {
    assert.equal(pinnedElasticaCurvature(0, 2), 0);
  });

  test("is 4kK/L from the tabulated K(1/2)", () => {
    const expected: number = (4 * Math.SQRT1_2 * 1.8540746773013719) / 3;
    assert.ok(Math.abs(pinnedElasticaCurvature(0.5, 3) - expected) <= 4e-15);
  });

  test("scales inversely with the arc", () => {
    assert.ok(Math.abs(pinnedElasticaCurvature(0.2, 1) - 4 * pinnedElasticaCurvature(0.2, 4)) <= 1e-15);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { segmentResidualDistance } from "./segmentResidualDistance";

describe("segmentResidualDistance", () => {
  test("is the Euclidean norm", () => {
    assert.equal(segmentResidualDistance(2, 3, 6), 7);
    assert.equal(segmentResidualDistance(-0, 0, 0), 0);
  });

  test("refuses a norm past binary64", () => {
    assert.throws(() => segmentResidualDistance(1.5e308, 1.5e308, 0), /witness distance/);
  });
});

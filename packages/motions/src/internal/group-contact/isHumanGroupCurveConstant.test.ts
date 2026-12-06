import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isHumanGroupCurveConstant } from "./isHumanGroupCurveConstant";

describe("isHumanGroupCurveConstant", () => {
  test("accepts only a degree-zero curve with a single key", () => {
    assert.equal(isHumanGroupCurveConstant({ times: [0], width: 3, degree: 0, coefficients: [1, 2, 3] }), true);
    assert.equal(isHumanGroupCurveConstant({ times: [0, 1], width: 3, degree: 0, coefficients: [1, 2, 3, 1, 2, 3] }), false);
    assert.equal(isHumanGroupCurveConstant({ times: [0], width: 3, degree: 1, coefficients: [1, 0, 2, 0, 3, 0] }), false);
  });
});

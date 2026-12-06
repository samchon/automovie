import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanHandWindowEllipse } from "./humanHandWindowEllipse";

describe("humanHandWindowEllipse", () => {
  test("peaks at one in the middle and falls as the cube of one less the squared radius", () => {
    assert.equal(humanHandWindowEllipse(0, 0), 1);
    assert.equal(humanHandWindowEllipse(0.5, 0), 0.421875);
    assert.equal(humanHandWindowEllipse(0, -0.5), 0.421875);
    assert.ok(Math.abs(humanHandWindowEllipse(0.6, 0) - 0.64 ** 3) <= 1e-15);
  });

  test("vanishes on and outside the unit circle", () => {
    assert.equal(humanHandWindowEllipse(1, 0), 0);
    assert.equal(humanHandWindowEllipse(0, -1), 0);
    assert.equal(humanHandWindowEllipse(0.8, 0.8), 0);
    assert.equal(humanHandWindowEllipse(-2, 3), 0);
  });
});

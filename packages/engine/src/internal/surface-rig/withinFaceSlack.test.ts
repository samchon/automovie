import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withinFaceSlack } from "./withinFaceSlack";

describe("withinFaceSlack", () => {
  test("admits the unit interval and a 1e-9 margin on either side", () => {
    for (const value of [0, 0.5, 1, -1e-9, 1 + 1e-9])
      assert.equal(withinFaceSlack(value), true, `${value}`);
  });

  test("refuses a coordinate past the margin", () => {
    for (const value of [-2e-9, 1 + 2e-9, -1, 2])
      assert.equal(withinFaceSlack(value), false, `${value}`);
  });
});

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { digitName } from "./digitName";

describe("digitName", () => {
  test("capitalizes the digit and drops its three-letter surface", () => {
    assert.equal(digitName("indexTip"), "Index");
    assert.equal(digitName("littlePad"), "Little");
    assert.equal(digitName("thumbTip"), "Thumb");
  });
});

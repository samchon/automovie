import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { tipOf } from "./tipOf";

describe("tipOf", () => {
  test("maps a pad to its digit's tip and keeps a tip", () => {
    assert.equal(tipOf("middlePad"), "middleTip");
    assert.equal(tipOf("ringTip"), "ringTip");
  });
});

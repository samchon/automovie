import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rigToClinical } from "./rigToClinical";

describe("rigToClinical", () => {
  test("reads a rig angle as signed degrees from the clinical neutral", () => {
    assert.equal(rigToClinical(30, -1, 10), -20);
    assert.equal(rigToClinical(0, -1, 10), 10);
  });
});

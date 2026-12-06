import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { subjectOf } from "./subjectOf";

describe("subjectOf", () => {
  test("names the partner cast in each role", () => {
    const partners = { bearer: "ana", borne: "ben", second: "cho" };
    assert.equal(subjectOf(partners, "bearer"), "ana");
    assert.equal(subjectOf(partners, "borne"), "ben");
    assert.equal(subjectOf(partners, "second"), "cho");
  });
});

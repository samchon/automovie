import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fault } from "./fault";

describe("fault", () => {
  test("prefixes an error's message with the query station", () => {
    assert.equal(fault(2.5, new Error("extent 0: outside")), "View source at station 2.5 mm: extent 0: outside");
  });

  test("states a thrown non-error as text", () => {
    assert.equal(fault(-1, "broken"), "View source at station -1 mm: broken");
  });
});

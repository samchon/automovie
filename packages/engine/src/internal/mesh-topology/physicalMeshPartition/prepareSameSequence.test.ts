import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSameSequence } from "./prepareSameSequence";

describe("prepareSameSequence", () => {
  const same = prepareSameSequence<string | null>(["a", null, "b"]);

  test("accepts the same elements in the same order", () => {
    assert.equal(same(["a", null, "b"]), true);
  });

  test("refuses another order, element or length", () => {
    assert.equal(same(["b", null, "a"]), false);
    assert.equal(same(["a", "c", "b"]), false);
    assert.equal(same(["a", null]), false);
    assert.equal(same(["a", null, "b", "c"]), false);
  });
});

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lists } from "./lists";

describe("lists", () => {
  test("wraps one split per quarter into one-point lists", () => {
    assert.deepEqual(lists(["a", "b", "c", "d"], undefined), {
      success: true,
      value: [["a"], ["b"], ["c"], ["d"]],
    });
  });

  test("keeps split lists as given and reads no lists from neither form", () => {
    assert.deepEqual(lists(undefined, [["a", "b"], [], ["c"], []]), {
      success: true,
      value: [["a", "b"], [], ["c"], []],
    });
    assert.deepEqual(lists(undefined, undefined), {
      success: true,
      value: undefined,
    });
  });

  test("refuses a source declaring both forms", () => {
    const out = lists(["a"], [["b"]]);
    assert.equal(out.success, false);
  });
});

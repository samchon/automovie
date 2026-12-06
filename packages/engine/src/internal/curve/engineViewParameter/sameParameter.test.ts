import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameParameter } from "./sameParameter";

describe("sameParameter", () => {
  test("compares endpoint data, not identity", () => {
    assert.equal(
      sameParameter({ type: "root", pole: 1, end: "top" }, { type: "root", pole: 1, end: "top" }),
      true,
    );
    assert.equal(
      sameParameter({ type: "root", pole: 1, end: "top" }, { type: "root", pole: 1, end: "bottom" }),
      false,
    );
    assert.equal(
      sameParameter({ type: "angle", bottom: 0, top: 2 }, { type: "angle", bottom: 0, top: 2 }),
      true,
    );
    assert.equal(
      sameParameter({ type: "angle", bottom: 0, top: 2 }, { type: "angle", bottom: 0, top: 3 }),
      false,
    );
    assert.equal(sameParameter({ type: "angle", bottom: 0, top: 2 }, undefined), false);
    assert.equal(
      sameParameter({ type: "root", pole: 0, end: "bottom" }, { type: "angle", bottom: 0, top: 2 }),
      false,
    );
  });
});

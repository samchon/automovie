import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { same } from "./same";

describe("same", () => {
  test("compares root maps by pole and end", () => {
    assert.equal(same({ type: "root", pole: 1, end: "top" }, { type: "root", pole: 1, end: "top" }), true);
    assert.equal(same({ type: "root", pole: 1, end: "top" }, { type: "root", pole: 1, end: "bottom" }), false);
    assert.equal(same({ type: "root", pole: 1, end: "top" }, { type: "root", pole: 2, end: "top" }), false);
  });

  test("compares angle maps by both poles", () => {
    assert.equal(same({ type: "angle", bottom: 0, top: 5 }, { type: "angle", bottom: 0, top: 5 }), true);
    assert.equal(same({ type: "angle", bottom: 0, top: 5 }, { type: "angle", bottom: 0, top: 6 }), false);
  });

  test("tells maps of different types apart", () => {
    assert.equal(same({ type: "root", pole: 0, end: "bottom" }, { type: "angle", bottom: 0, top: 5 }), false);
    assert.equal(same({ type: "angle", bottom: 0, top: 5 }, { type: "root", pole: 0, end: "bottom" }), false);
  });
});

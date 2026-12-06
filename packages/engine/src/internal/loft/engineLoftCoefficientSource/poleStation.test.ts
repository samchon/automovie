import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { poleStation } from "./poleStation";

describe("poleStation", () => {
  test("reads both poles of an angle map", () => {
    assert.equal(poleStation({ type: "angle", bottom: -1, top: 11 }, "bottom"), -1);
    assert.equal(poleStation({ type: "angle", bottom: -1, top: 11 }, "top"), 11);
  });

  test("reads a root map's pole only on its own end", () => {
    assert.equal(poleStation({ type: "root", pole: 12, end: "top" }, "top"), 12);
    assert.equal(poleStation({ type: "root", pole: 12, end: "top" }, "bottom"), undefined);
  });
});

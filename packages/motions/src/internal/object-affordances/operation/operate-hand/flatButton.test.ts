import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { flatButton } from "./flatButton";

describe("flatButton", () => {
  test("calls a button facing straight up or down flat", () => {
    assert.equal(flatButton({ x: 0, y: 1, z: 0 }), true);
    assert.equal(flatButton({ x: 0, y: -1, z: 0 }), true);
  });

  test("calls a button with any horizontal facing not flat", () => {
    assert.equal(flatButton({ x: 0, y: 0, z: 1 }), false);
    assert.equal(flatButton({ x: 1e-6, y: 1, z: 0 }), false);
  });
});

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareComponent } from "./prepareComponent";

describe("prepareComponent", () => {
  it("reads the named component", () => {
    const v = { x: 1, y: 2, z: 3 };
    assert.deepEqual((["x", "y", "z"] as const).map((axis) => prepareComponent(axis)(v)), [1, 2, 3]);
  });
});

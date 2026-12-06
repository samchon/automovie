import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanConstructionViewPoint } from "./humanConstructionViewPoint";

describe("humanConstructionViewPoint", () => {
  test("converts millimetres to metres component by component", () => {
    assert.deepEqual(humanConstructionViewPoint([1000, -2500, 0]), { x: 1, y: -2.5, z: 0 });
    assert.deepEqual(humanConstructionViewPoint([250, 4000, -500]), { x: 0.25, y: 4, z: -0.5 });
  });

  test("keeps signed zero", () => {
    assert.ok(Object.is(humanConstructionViewPoint([-0, 0, 0]).x, -0));
  });
});

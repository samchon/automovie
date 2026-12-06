import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { flat } from "./flat";

describe("flat", () => {
  test("removes the component along a unit axis", () => {
    assert.deepEqual(flat({ x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 1 }), { x: 1, y: 2, z: 0 });
  });

  test("leaves a vector already orthogonal to the axis", () => {
    assert.deepEqual(flat({ x: 0, y: 5, z: 0 }, { x: 1, y: 0, z: 0 }), { x: 0, y: 5, z: 0 });
  });
});

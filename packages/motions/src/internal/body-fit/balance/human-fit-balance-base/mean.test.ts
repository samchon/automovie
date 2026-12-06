import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { mean } from "./mean";

describe("mean", () => {
  test("averages the floor points' x and z", () => {
    assert.deepEqual(mean([{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 4 }, { x: 0, z: 4 }]), { x: 1, z: 2 });
  });

  test("returns a single point itself", () => {
    assert.deepEqual(mean([{ x: -3, z: 0.5 }]), { x: -3, z: 0.5 });
  });
});

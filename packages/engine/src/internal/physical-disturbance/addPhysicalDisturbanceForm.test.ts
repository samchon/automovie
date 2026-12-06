import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";

describe("addPhysicalDisturbanceForm", () => {
  test("adds the second point once by default", () => {
    assert.deepEqual(addPhysicalDisturbanceForm({ x: 1, z: 2 }, { x: 3, z: 4 }), { x: 4, z: 6 });
  });

  test("adds the second point scaled", () => {
    assert.deepEqual(addPhysicalDisturbanceForm({ x: 1, z: 2 }, { x: 3, z: 4 }, -1), { x: -2, z: -2 });
  });
});

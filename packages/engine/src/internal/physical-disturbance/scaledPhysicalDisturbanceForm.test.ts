import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

describe("scaledPhysicalDisturbanceForm", () => {
  test("scales both floor components", () => {
    assert.deepEqual(scaledPhysicalDisturbanceForm({ x: 1.5, z: -2 }, 2), { x: 3, z: -4 });
  });
});

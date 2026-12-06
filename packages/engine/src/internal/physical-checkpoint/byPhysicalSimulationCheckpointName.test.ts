import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { byPhysicalSimulationCheckpointName } from "./byPhysicalSimulationCheckpointName";

describe("byPhysicalSimulationCheckpointName", () => {
  test("names each present value by its body id", () => {
    assert.deepEqual(byPhysicalSimulationCheckpointName(["a", "b", "c"], [1, undefined, 3]), { a: 1, c: 3 });
  });

  test("names nothing when no value is present", () => {
    assert.deepEqual(byPhysicalSimulationCheckpointName(["a"], []), {});
  });
});

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scalarFirstQuaternion } from "./scalarFirstQuaternion";

test("moves the scalar ahead of the vector part", () => {
  assert.deepEqual(scalarFirstQuaternion(0.1, 0.2, 0.3, 0.9), [0.9, 0.1, 0.2, 0.3]);
});

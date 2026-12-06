import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readLightQuaternionFault } from "./readLightQuaternionFault";

describe("readLightQuaternionFault", () => {
  test("accepts a unit quaternion", () => {
    assert.equal(readLightQuaternionFault([0, 0, 0, 1]), null);
    assert.equal(readLightQuaternionFault([0.5, 0.5, 0.5, 0.5]), null);
  });

  test("names the length of a non-unit quaternion", () => {
    assert.equal(readLightQuaternionFault([0, 0, 0, 2]), "must be a unit quaternion (length 1), but length was 2");
  });
});

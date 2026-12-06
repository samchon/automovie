import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readXpbdJointAxisUnit } from "./readXpbdJointAxisUnit";

describe("readXpbdJointAxisUnit", () => {
  test("reads each joint axis as a fresh unit vector", () => {
    assert.deepEqual(readXpbdJointAxisUnit("x"), { x: 1, y: 0, z: 0 });
    assert.deepEqual(readXpbdJointAxisUnit("y"), { x: 0, y: 1, z: 0 });
    assert.deepEqual(readXpbdJointAxisUnit("z"), { x: 0, y: 0, z: 1 });
    assert.notEqual(readXpbdJointAxisUnit("x"), readXpbdJointAxisUnit("x"));
  });
});

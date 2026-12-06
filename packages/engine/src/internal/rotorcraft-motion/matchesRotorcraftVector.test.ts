import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { matchesRotorcraftVector } from "./matchesRotorcraftVector";

describe("matchesRotorcraftVector", (): void => {
  const eps: number = Number.EPSILON;

  test("allows a gap of 32 epsilon for vectors no longer than one", (): void => {
    const small = { x: 0.5, y: 0, z: 0 };
    assert.equal(matchesRotorcraftVector(small, small, 32 * eps), true);
    assert.equal(matchesRotorcraftVector(small, small, 33 * eps), false);
  });

  test("scales the allowance with the longer vector", (): void => {
    const a = { x: 0, y: 1000, z: 0 };
    const b = { x: 0, y: 0, z: 1 };
    assert.equal(matchesRotorcraftVector(a, b, 32 * eps * 1000), true);
    assert.equal(matchesRotorcraftVector(b, a, 33 * eps * 1000), false);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rootPhysicalSettle } from "./rootPhysicalSettle";

describe("rootPhysicalSettle", () => {
  test("follows parents to the self-parented root", () => {
    const parent = [0, 0, 1, 3, 3, 2];
    assert.equal(rootPhysicalSettle(parent, 5), 0);
    assert.equal(rootPhysicalSettle(parent, 4), 3);
    assert.equal(rootPhysicalSettle(parent, 0), 0);
  });

  test("leaves the parents unchanged", () => {
    const parent = [0, 0, 1];
    rootPhysicalSettle(parent, 2);
    assert.deepEqual(parent, [0, 0, 1]);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeWarmPlace } from "./writeWarmPlace";

describe("writeWarmPlace", () => {
  test("writes a normal row by its owner, patch and row", () => {
    assert.equal(writeWarmPlace([0, 3, 1, 2]), "n3.1:2");
  });

  test("writes a friction row by its tangent signs", () => {
    assert.equal(writeWarmPlace([1, 3, 1, 0]), "p3.1:-1-1");
    assert.equal(writeWarmPlace([1, 3, 1, 1]), "p3.1:-11");
    assert.equal(writeWarmPlace([1, 3, 1, 2]), "p3.1:1-1");
    assert.equal(writeWarmPlace([1, 3, 1, 3]), "p3.1:11");
  });

  test("writes torsion, actuator and grouped-bound rows", () => {
    assert.equal(writeWarmPlace([2, 4, 0, 0]), "t4.0:-1");
    assert.equal(writeWarmPlace([2, 4, 0, 1]), "t4.0:1");
    assert.equal(writeWarmPlace([3, 5, 2, 0]), "c5:2-");
    assert.equal(writeWarmPlace([3, 5, 2, 1]), "c5:2+");
    assert.equal(writeWarmPlace([4, 6, 0, 0]), "b6");
  });
});

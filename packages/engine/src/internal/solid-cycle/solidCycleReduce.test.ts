import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidCycleReduce } from "./solidCycleReduce";

describe("solidCycleReduce", () => {
  test("reduces into [0, period)", () => {
    assert.equal(solidCycleReduce(7, 5), 2);
    assert.equal(solidCycleReduce(-1, 5), 4);
    assert.equal(solidCycleReduce(10, 5), 0);
    assert.equal(solidCycleReduce(2.5, 5), 2.5);
  });

  test("keeps the signed zero of a negative whole multiple", () => {
    assert.equal(Object.is(solidCycleReduce(-5, 5), -0), true);
  });
});

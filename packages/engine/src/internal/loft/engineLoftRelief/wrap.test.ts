import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { wrap } from "./wrap";

describe("wrap", () => {
  test("keeps a phase already in one turn", () => {
    assert.equal(wrap(0), 0);
    assert.equal(wrap(5), 5);
  });

  test("reduces a full turn to zero and a larger phase by whole turns", () => {
    assert.equal(wrap(2 * Math.PI), 0);
    assert.equal(wrap(7), 7 - 2 * Math.PI);
  });

  test("lifts a negative phase into [0, 2π)", () => {
    assert.equal(wrap(-Math.PI / 2), -Math.PI / 2 + 2 * Math.PI);
  });
});

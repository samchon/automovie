import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import type { IState } from "./IState";
import { cheaper } from "./cheaper";

describe("cheaper", () => {
  test("orders by span first, whatever the motion and approach", () => {
    assert.equal(cheaper(state(1, 9, 9), state(2, 0, 0)), true);
    assert.equal(cheaper(state(2, 0, 0), state(1, 9, 9)), false);
  });

  test("breaks a span tie by motion, then a motion tie by approach", () => {
    assert.equal(cheaper(state(1, 1, 9), state(1, 2, 0)), true);
    assert.equal(cheaper(state(1, 2, 1), state(1, 2, 2)), true);
    assert.equal(cheaper(state(1, 2, 2), state(1, 2, 1)), false);
  });

  test("is strict: an equal state is not cheaper than itself", () => {
    assert.equal(cheaper(state(1, 2, 3), state(1, 2, 3)), false);
  });
});

function state(span: number, motion: number, approach: number): IState {
  return { active: [], span, motion, approach };
}

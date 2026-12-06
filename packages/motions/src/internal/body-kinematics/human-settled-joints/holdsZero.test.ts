import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { holdsZero } from "./holdsZero";

test("holds zero inside or on a range's bounds and for an immobile axis", () => {
  assert.equal(holdsZero(null), true);
  assert.equal(holdsZero({ min: -10, max: 20 }), true);
  assert.equal(holdsZero({ min: 0, max: 20 }), true);
  assert.equal(holdsZero({ min: -20, max: 0 }), true);
});

test("refuses a range lying wholly to one side of zero", () => {
  assert.equal(holdsZero({ min: 5, max: 20 }), false);
  assert.equal(holdsZero({ min: -20, max: -5 }), false);
});

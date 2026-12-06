import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { coordinate } from "./coordinate";
import { leg } from "./leg";

test("spans a leg joint over its range from its start", () => {
  assert.deepEqual(leg({ min: -10, max: 120 }, 30), coordinate(30, -10, 120, 130));
});

test("fixes a joint without a range at its start", () => {
  assert.deepEqual(leg(undefined, 30), coordinate(30, 30, 30, 0));
});

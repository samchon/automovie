import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointOutwardInterval } from "./pointOutwardInterval";

describe("pointOutwardInterval", () => {
  test("encloses a literal value exactly", () => {
    assert.deepEqual(pointOutwardInterval(-2.5), [-2.5, -2.5]);
  });
});

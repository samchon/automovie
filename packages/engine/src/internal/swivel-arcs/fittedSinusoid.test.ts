import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fittedSinusoid } from "./fittedSinusoid";

describe("fittedSinusoid", () => {
  test("recovers a + b cos s + c sin s from its values at 0, 90 and 180 degrees", () => {
    // f(0) = a + b = 5, f(90) = a + c = 4, f(180) = a - b = 1.
    assert.deepEqual(fittedSinusoid(5, 4, 1), { a: 3, b: 2, c: 1 });
  });
});

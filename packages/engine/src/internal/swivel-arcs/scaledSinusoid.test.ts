import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { scaledSinusoid } from "./scaledSinusoid";

describe("scaledSinusoid", () => {
  test("scales every coefficient", () => {
    assert.deepEqual(scaledSinusoid({ a: 3, b: 2, c: 1 }, -2), { a: -6, b: -4, c: -2 });
  });
});

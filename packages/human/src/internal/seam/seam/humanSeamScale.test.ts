import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamScale } from "./humanSeamScale";

describe("humanSeamScale", () => {
  test("multiplies every component into a new array", () => {
    const a: number[] = [1, -2, 0.5];
    assert.deepEqual(humanSeamScale(a, -2), [-2, 4, -1]);
    assert.deepEqual(a, [1, -2, 0.5]);
  });
});

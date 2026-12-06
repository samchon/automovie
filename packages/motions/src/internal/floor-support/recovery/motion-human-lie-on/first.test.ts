import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { first } from "./first";

describe("first", () => {
  test("reads the channel's one value at each ratio", () => {
    const read = first((ratio: number): number[] => [2 * ratio, -1]);
    assert.equal(read(0.25), 0.5);
    assert.equal(read(1), 2);
  });
});

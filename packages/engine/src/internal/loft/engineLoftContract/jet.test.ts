import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { jet } from "./jet";

describe("jet", () => {
  test("borrows entries on and within the bound", () => {
    const values: readonly number[] = [-3, 0, 3];
    assert.strictEqual(jet("frame", values, 3), values);
  });

  test("refuses the first entry beyond the bound, naming the producer", () => {
    assert.throws(() => jet("frame", [0, -4, 5], 3), /frame: entry 1 is -4, outside the bound 3/);
  });

  test("refuses an overflowed entry under the finite bound", () => {
    assert.throws(() => jet("frame", [Infinity], Number.MAX_VALUE), /entry 0 is Infinity/);
  });
});

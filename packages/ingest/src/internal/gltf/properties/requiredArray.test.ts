import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { requiredArray } from "./requiredArray";

describe("requiredArray", (): void => {
  test("returns the authored array itself", (): void => {
    const nodes: unknown[] = [{}];
    assert.equal(requiredArray(nodes, "nodes"), nodes);
    assert.deepEqual(requiredArray([], "nodes"), []);
  });

  test("names the path of a missing or non-array value", (): void => {
    for (const value of [undefined, null, {}, "[]", { length: 0 }])
      assert.throws(() => requiredArray(value, "nodes"), { message: "nodes must be an array." });
  });
});

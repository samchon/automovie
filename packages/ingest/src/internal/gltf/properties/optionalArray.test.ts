import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { optionalArray } from "./optionalArray";

describe("optionalArray", (): void => {
  test("reads an omitted array as empty and returns an authored one", (): void => {
    assert.deepEqual(optionalArray(undefined, "nodes"), []);
    assert.deepEqual(optionalArray([{}], "nodes"), [{}]);
  });

  test("refuses an explicit value of the wrong shape, null included", (): void => {
    for (const value of [null, {}, 0])
      assert.throws(() => optionalArray(value, "nodes"), { message: "nodes must be an array." });
  });
});

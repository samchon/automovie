import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { optionalObject } from "./optionalObject";

describe("optionalObject", (): void => {
  test("reads an omitted record as empty and returns an authored one", (): void => {
    assert.deepEqual(optionalObject(undefined, "asset"), {});
    assert.deepEqual(optionalObject({ version: "2.0" }, "asset"), { version: "2.0" });
  });

  test("refuses an explicit value of the wrong shape", (): void => {
    for (const value of [null, [], "asset"])
      assert.throws(() => optionalObject(value, "asset"), { message: "asset must be an object." });
  });
});

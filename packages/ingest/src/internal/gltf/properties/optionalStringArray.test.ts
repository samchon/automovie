import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { optionalStringArray } from "./optionalStringArray";

describe("optionalStringArray", (): void => {
  test("reads an omitted list as empty and keeps exact spellings", (): void => {
    assert.deepEqual(optionalStringArray(undefined, "extensions"), []);
    assert.deepEqual(optionalStringArray([" EXT_test ", "EXT_test"], "extensions"), [" EXT_test ", "EXT_test"]);
  });

  test("names the first blank or non-string member", (): void => {
    assert.throws(() => optionalStringArray(["EXT_test", "  "], "extensions"), {
      message: "extensions[1] must be a non-blank string.",
    });
    assert.throws(() => optionalStringArray([4], "extensions"), {
      message: "extensions[0] must be a non-blank string.",
    });
  });

  test("refuses an explicit list of the wrong shape", (): void => {
    assert.throws(() => optionalStringArray("EXT_test", "extensions"), { message: "extensions must be an array." });
  });
});

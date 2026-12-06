import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeTag } from "./readTrueTypeTag";

describe("readTrueTypeTag", (): void => {
  test("reads four bytes as their characters, spaces and slashes included", (): void => {
    const bytes = openTrueTypeBytes(new TextEncoder().encode("OS/2cvt "));
    assert.equal(readTrueTypeTag(bytes, 0, "table record"), "OS/2");
    assert.equal(readTrueTypeTag(bytes, 4, "table record"), "cvt ");
    assert.throws(() => readTrueTypeTag(bytes, 5, "table record"), {
      message: "TrueType table record at byte 5 with length 4 lies outside the 8 font bytes",
    });
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { BONE_INDEX } from "./BONE_INDEX";
import { BONE_NAMES } from "./BONE_NAMES";

describe("BONE_NAMES", () => {
  test("lists each bone once, at its fixed index", () => {
    assert.equal(new Set(BONE_NAMES).size, BONE_NAMES.length);
    BONE_NAMES.forEach((name, index: number) => {
      assert.equal(BONE_INDEX[name], index);
    });
  });
});

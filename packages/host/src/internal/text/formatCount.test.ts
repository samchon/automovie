import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { formatCount } from "./formatCount";

describe("formatCount", () => {
  test("formats zero, one and many counts with regular plurals", () => {
    assert.equal(formatCount(0, "file"), "0 files");
    assert.equal(formatCount(1, "file"), "1 file");
    assert.equal(formatCount(2, "file"), "2 files");
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readPchipSecants } from "./readPchipSecants";

describe("readPchipSecants", () => {
  test("divides each value step by its width", () => {
    assert.deepEqual(readPchipSecants([1, 2], [0, 2, 8]), [2, 3]);
  });
});

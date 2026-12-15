import assert from "node:assert/strict";
import { test } from "vitest";

import { parseJsonFile } from "./parseJsonFile";

test("identifies the malformed JSON file and preserves the parse error", () => {
  assert.throws(
    () => parseJsonFile("{ a:", "docs/props.json"),
    (error: unknown): boolean =>
      error instanceof Error &&
      error.message === "docs/props.json is not JSON" &&
      error.cause instanceof SyntaxError,
  );
});

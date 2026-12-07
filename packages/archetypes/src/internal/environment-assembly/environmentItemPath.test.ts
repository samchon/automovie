import assert from "node:assert/strict";
import { test } from "vitest";
import { environmentItemPath } from "./environmentItemPath";

test("quotes the item key as a JSON string index", (): void => {
  assert.equal(environmentItemPath("hall"), '$input.items["hall"]');
});

test("escapes spaces and quotes inside the key", (): void => {
  assert.equal(environmentItemPath('north "wing" 2'), '$input.items["north \\"wing\\" 2"]');
});

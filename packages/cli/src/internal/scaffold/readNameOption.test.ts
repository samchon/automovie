import assert from "node:assert/strict";
import { test } from "node:test";

import { readNameOption } from "./readNameOption";

test("preserves the typed name for the template's own admission", () => {
  assert.equal(readNameOption("  film-take  "), "  film-take  ");
});

test("refuses absent names, whitespace and the following option token", () => {
  for (const value of [undefined, "", " \t ", "--template"])
    assert.throws(() => readNameOption(value), /needs one non-blank package name/u);
});

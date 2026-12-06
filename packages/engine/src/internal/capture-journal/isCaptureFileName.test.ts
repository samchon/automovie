import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isCaptureFileName } from "./isCaptureFileName";

void test("admits a plain name inside the output directory", () => {
  for (const name of ["frame-0001.png", ".hidden", "a..b", "\u00e9t\u00e9.json"]) assert.equal(isCaptureFileName(name), true);
});

void test("refuses path steps, separators, device prefixes, NUL and non-strings", () => {
  for (const name of ["", ".", "..", "a/b", "a\\b", "C:frame", "a\u0000b"]) assert.equal(isCaptureFileName(name), false, name);
  assert.equal(isCaptureFileName(7), false);
  assert.equal(isCaptureFileName(null), false);
});

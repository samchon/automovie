import assert from "node:assert/strict";
import { test } from "node:test";

import { readErrorCode } from "./readErrorCode";

test("uses an errno code only from an Error", () => {
  const missing: NodeJS.ErrnoException = Object.assign(new Error("missing"), {
    code: "ENOENT",
  });
  assert.equal(readErrorCode(missing), "ENOENT");
  assert.equal(readErrorCode(new Error("plain error")), undefined);
  assert.equal(readErrorCode({ code: "ENOENT" }), undefined);
});

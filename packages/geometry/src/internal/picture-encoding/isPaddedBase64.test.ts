import assert from "node:assert/strict";
import { test } from "vitest";

import { isPaddedBase64 } from "./isPaddedBase64";

test("checks padding through the last quartet of a large payload", (): void => {
  const prefix: string = "ab+/".repeat(1 << 20);
  for (const tail of ["", "MQ==", "MTI=", "MTIz"])
    assert.ok(isPaddedBase64(prefix + tail));
  for (const tail of ["A", "AAA", "A===", "==AA", "AA=A", "AA-_", "AAA\n"])
    assert.equal(isPaddedBase64(prefix + tail), false);
  assert.equal(isPaddedBase64(""), false);
});

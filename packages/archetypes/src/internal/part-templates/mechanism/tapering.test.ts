import assert from "node:assert/strict";
import { test } from "vitest";

import { tapering } from "./tapering";

test("gives the size of an even taper at its ends, between them and beyond", (): void => {
  for (const [at, size] of [[1, 0.6], [2, 0.1], [1.5, 0.35], [0, 1.1]] as const) {
    const found = tapering(at, [1, 0.6], [2, 0.1]);
    assert.ok(typeof found === "number" && Math.abs(found - size) <= 1e-12, `${at}`);
  }
});

test("keeps a taper whose place is drawn as a relation", (): void => {
  const found = tapering({ dimension: "at" }, [1, 0.6], [2, 0.1]);
  assert.equal(typeof found, "object");
});

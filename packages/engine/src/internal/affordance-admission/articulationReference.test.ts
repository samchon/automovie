import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { articulationReference } from "./articulationReference";

describe("articulationReference", (): void => {
  test("builds an unresolved reference input", (): void => {
    assert.deepEqual(articulationReference("door", 0.5), { success: false, kind: "reference", id: "door", travel: 0.5 });
  });
});

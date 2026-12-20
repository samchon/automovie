import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { decaySubdivisionSharpness } from "./decaySubdivisionSharpness";

describe("decaySubdivisionSharpness", () => {
  test("lowers a finite sharpness by one level down to zero and keeps 10 and above infinitely sharp", () => {
    assert.deepEqual([0, 0.5, 2.5, 10, 12].map(decaySubdivisionSharpness), [0, 0, 1.5, 10, 10]);
  });
});

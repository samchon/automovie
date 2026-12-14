import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countAtLeast } from "./countAtLeast";

describe("countAtLeast", (): void => {
  test("accepts the minimum itself and refuses one less under the caller's label", (): void => {
    countAtLeast(3, 3, "segments");
    countAtLeast(8, 3, "segments");
    assert.throws(() => countAtLeast(2, 3, "segments"), /^Error: segments must be a safe integer >= 3$/);
  });
});

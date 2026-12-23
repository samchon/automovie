import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SLIDING_COMPILATION } from "../internal/test/SLIDING_COMPILATION";
import { AutoMovieCompilerMotionStoring } from "./AutoMovieCompilerMotionStoring";

describe("Storing a motion", (): void => {
  test("equal motions give equal bytes, and another program gives others", (): void => {
    const bytes = (identity: string): Uint8Array => {
      const stored = AutoMovieCompilerMotionStoring.store({ compilation: SLIDING_COMPILATION, identity });
      assert.ok(stored.success);
      return stored.value;
    };
    assert.deepEqual(bytes("one"), bytes("one"));
    assert.notDeepEqual(bytes("one"), bytes("two"));
  });
});

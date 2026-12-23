import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SLIDING_COMPILATION } from "../internal/test/SLIDING_COMPILATION";
import { AutoMovieCompilerMotionLoading } from "./AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerMotionStoring } from "./AutoMovieCompilerMotionStoring";

describe("Loading a motion", (): void => {
  const stored = (): Uint8Array => {
    const bytes = AutoMovieCompilerMotionStoring.store({ compilation: SLIDING_COMPILATION, identity: "one" });
    assert.ok(bytes.success);
    return bytes.value;
  };

  test("what is read equals what was stored", (): void => {
    const loaded = AutoMovieCompilerMotionLoading.load({ bytes: stored(), identity: "one" });
    assert.ok(loaded.success);
    assert.deepEqual(loaded.value, SLIDING_COMPILATION);
  });

  test("a damage, a cut and another program are refused", (): void => {
    const damaged: Uint8Array = stored().slice();
    const middle: number = damaged.length >> 1;
    damaged[middle] = (damaged[middle] ?? 0) ^ 1;
    assert.equal(AutoMovieCompilerMotionLoading.load({ bytes: damaged, identity: "one" }).success, false);
    assert.equal(AutoMovieCompilerMotionLoading.load({ bytes: stored().slice(0, -4), identity: "one" }).success, false);
    assert.equal(AutoMovieCompilerMotionLoading.load({ bytes: stored(), identity: "two" }).success, false);
  });
});

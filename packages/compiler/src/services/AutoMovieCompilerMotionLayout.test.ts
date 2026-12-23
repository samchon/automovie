import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerMotionLayout } from "./AutoMovieCompilerMotionLayout";

describe("The form of stored motions", (): void => {
  const read = (identity: string): string => {
    const layout = AutoMovieCompilerMotionLayout.read({ identity });
    assert.ok(layout.success);
    return layout.value;
  };

  test("one program has one form, and another program has another one", (): void => {
    assert.equal(read("program-1"), read("program-1"));
    assert.notEqual(read("program-1"), read("program-2"));
  });
});

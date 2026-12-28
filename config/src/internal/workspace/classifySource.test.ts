import assert from "node:assert/strict";
import { test } from "vitest";

import { classifySource } from "./classifySource.ts";

test("knows a suite by every ending TypeScript compiles, and a fixture and a tool by their folder", (): void => {
  for (const ending of ["ts", "tsx", "mts", "cts"]) {
    assert.equal(classifySource(`src/play.test.${ending}`), "test");
    assert.equal(classifySource(`src/internal/test/box.test.${ending}`), "test");
    assert.equal(classifySource(`src/internal/test/box.${ending}`), "fixture");
    assert.equal(classifySource(`src/executable/run.${ending}`), "tool");
    assert.equal(classifySource(`src/play.${ending}`), "source");
  }
  assert.equal(classifySource("lib/play.test.d.mts"), "test");
  assert.equal(classifySource("lib/internal/test/box.d.ts"), "fixture");
  assert.equal(classifySource("src/latest.ts"), "source");
  assert.equal(classifySource("src/shape/executable/run.ts"), "source");
});

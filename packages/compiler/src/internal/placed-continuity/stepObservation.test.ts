import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";

const measureContinuity = AutoMovieCompiler.statelessMotion().audit.inspection.continuity;

test("an unusable first observation excludes all work on the second", () => {
  const valid: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  for (const transform of [
    { ...valid, rotation: { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0, w: 0 } },
    { ...valid, translation: { x: Infinity, y: 0, z: 0 } },
    valid,
  ]) {
    let reads = 0;
    const answer = measureContinuity({
      kind: "step",
      path: "foot",
      boundary: "continuous",
      before: { seconds: 0, transform },
      after: { seconds: 1, get transform() { ++reads; return valid; } },
    });
    assert.equal(reads, transform === valid ? 1 : 0);
    assert.equal(answer.value.type, transform === valid ? "checked" : "unsupported");
  }
});

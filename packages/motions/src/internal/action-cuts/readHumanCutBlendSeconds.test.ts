import type { IAutoMovieMotionHumanCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { readHumanCutBlendSeconds } from "./readHumanCutBlendSeconds";

test("blends a forced cut fastest and a whole-body change slowest", () => {
  // The names order the blends by how much of the body a cut changes and how
  // little the performer chooses it: a blow, a defence, a voluntary gesture,
  // a change of the whole body's action.
  const names: readonly IAutoMovieMotionHumanCut.Blend[] = [
    "reflex",
    "quick",
    "smooth",
    "deliberate",
  ];
  const seconds: number[] = names.map(readHumanCutBlendSeconds);
  assert.ok(seconds[0]! > 0);
  for (let i: number = 1; i < seconds.length; ++i)
    assert.ok(seconds[i]! > seconds[i - 1]!, names[i]);
});

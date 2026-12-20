import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { catchFeatures } from "./catchFeatures";
import { checkMotionFeatureCase } from "./checkMotionFeatureCase";
import { throwFeatures } from "./throwFeatures";

test("absent chest-pass staging fails before any attempt to play the catch", () => {
  const unstaged = [...catchFeatures({}), ...throwFeatures({})];
  const compiler = new AutoMovieCompiler();
  try {
    for (const name of ["catch-one-hand", "catch-two-palms", "throw-catch-paired"]) {
      const feature = unstaged.find((row) => row.name === name);
      assert.ok(feature, name);
      const capture = checkMotionFeatureCase(compiler, feature);
      assert.equal(capture.verdicts?.[0]?.name, "missing authored input");
      assert.equal(capture.verdicts?.[0]?.passed, false);
      assert.match(capture.verdicts![0]!.detail, /palm marks/);
    }
  } finally {
    compiler.close();
  }
});

import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

test("the admitted person keeps the stated posture, joint ranges and age", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  const stated = {
    ageYears: 40,
    posture: { base: "anatomical", shoulderAbduction: 30 },
    jointRanges: [{ joint: "leftLowerArm", flexion: { min: 0, max: 90 } }],
  } satisfies Omit<IAutoMovieHumanInput.IParameters["body"], "anatomy">;
  const human = {
    type: "human", id: "stated",
    parameters: { body: { ...stated, anatomy: { sex: "female", stature: 1690 } } },
  } satisfies IAutoMovieHumanInput;
  try {
    const prepared = compiler.model.product(
      { type: "skin", id: "skin", human, detail: "draw" }, { type: "skinPreparation" },
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const { anatomy, ...rest } = prepared.value.parameters.body;
    assert.equal(anatomy.stature, 1690);
    assert.deepEqual(rest, stated);
  } finally {
    compiler.close();
  }
});

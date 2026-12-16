import assert from "node:assert/strict";

import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";

test("keeps unobserved hands and feet independent within and across preparations", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  const limbs: ReturnType<typeof AutoMovieHumanBodyLaw.limbInputs> =
    AutoMovieHumanBodyLaw.limbInputs(input);
  const other: ReturnType<typeof AutoMovieHumanBodyLaw.limbInputs> =
    AutoMovieHumanBodyLaw.limbInputs(input);
  limbs.arms.left.length += 1;
  limbs.feet.right.breadth += 1;
  assert.deepEqual(limbs.arms.right, other.arms.right);
  assert.deepEqual(limbs.feet.left, other.feet.left);
  assert.notEqual(limbs.arms.left.length, other.arms.left.length);
  assert.notEqual(limbs.feet.right.breadth, other.feet.right.breadth);
});

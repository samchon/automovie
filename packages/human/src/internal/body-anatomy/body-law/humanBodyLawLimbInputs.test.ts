import assert from "node:assert/strict";

import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import type { IHumanBodyLaw } from "../IHumanBodyLaw";
import { humanBodyLawPrepareSources } from "./humanBodyLawPrepareSources";

test("keeps unobserved hands and feet independent within and across preparations", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  const limbs: IHumanBodyLaw.ILimbInputs = humanBodyLawPrepareSources(input).limbs;
  const other: IHumanBodyLaw.ILimbInputs = humanBodyLawPrepareSources(input).limbs;
  limbs.arms.left.length += 1;
  limbs.feet.right.breadth += 1;
  assert.deepEqual(limbs.arms.right, other.arms.right);
  assert.deepEqual(limbs.feet.left, other.feet.left);
  assert.notEqual(limbs.arms.left.length, other.arms.left.length);
  assert.notEqual(limbs.feet.right.breadth, other.feet.right.breadth);
});

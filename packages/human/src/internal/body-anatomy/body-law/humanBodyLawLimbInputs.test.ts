import assert from "node:assert/strict";

import type { IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import type { IHumanBodyLaw } from "../IHumanBodyLaw";
import type { IHumanBodySources } from "../IHumanBodySources";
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

test("a left arm that is 20 mm longer lengthens its own bones alone", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy = { ...input.body.anatomy, upperArmLength: 310, forearmLength: 245 };
  const equal: IHumanBodySources.IOriginal = humanBodyLawPrepareSources(input);
  const { upper, lower } = equal.limbs.arms;
  const unequal: IHumanBodySources.IOriginal = humanBodyLawPrepareSources({
    ...input,
    extremities: {
      ...input.extremities,
      arms: { left: { upperArmLength: upper.left + 12, forearmLength: lower.left + 8 }, right: {} },
    },
  });
  assert.deepEqual(unequal.limbs.arms.upper, { left: upper.left + 12, right: upper.right });
  assert.deepEqual(unequal.limbs.arms.lower, { left: lower.left + 8, right: lower.right });
  assert.deepEqual(unequal.limbRest().arm("right"), equal.limbRest().arm("right"));
});

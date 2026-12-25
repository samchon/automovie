import type { IAutoMovieModelDraw, IAutoMovieModelLaw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

/** A relation published in grams and centimetres: `2 * L ^ 3` grams between 12.5 and 25 cm. */
const mass: IAutoMovieModelLaw = {
  source: "study",
  inputs: [{ dimension: "length", unit: "m", minimum: 0.125, maximum: 0.25 }],
  value: {
    operator: "/",
    left: {
      operator: "*",
      left: 2,
      right: { operator: "^", left: { operator: "*", left: 100, right: { dimension: "length" } }, right: 3 },
    },
    right: 1000,
  },
  unit: "kg",
};
const trial: IAutoMovieModelDraw = {
  family: "fish", units: { length: "m", mass: "kg" }, fixed: { length: 0.25 }, laws: { mass },
};

test("a measured relation reads its inputs as numbers in their stated units and names its source", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel(trial);
  assert.ok(result.success);
  assert.equal(result.value.dimensions.mass, 31.25);
  assert.equal(result.value.provenance.figures.mass, "study");
  assert.equal(result.warnings, undefined);
});

test("a measured relation still gives a value beyond what was measured, with a warning", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel({ ...trial, fixed: { length: 0.5 } });
  assert.ok(result.success);
  assert.equal(result.value.dimensions.mass, 250);
  assert.deepEqual(result.warnings?.map(({ segments, feasible }) => ({ segments, feasible })), [
    { segments: ["laws", "mass"], feasible: { kind: "range", unit: "m", minimum: 0.125, maximum: 0.25 } },
  ]);
});

test("a measured relation tells an input that it does not list and a unit that it does not read", (): void => {
  for (const change of [
    { laws: { mass: { ...mass, inputs: [] } } },
    { units: { length: "kg", mass: "kg" } },
    { units: { length: "m", mass: "m" } },
  ] as const) {
    const result: ReturnType<typeof drawModel> = drawModel({ ...trial, ...change });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["laws", "mass"]]);
  }
});

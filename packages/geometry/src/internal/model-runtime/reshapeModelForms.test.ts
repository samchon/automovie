import type { IAutoMovieModelShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { modelForms } from "../model-form/modelForms";
import { ModelIssues } from "./ModelIssues";
import { reshapeModelForms } from "./reshapeModelForms";

const block = (height: number): IAutoMovieModelShape => ({ type: "box", width: 1, height, depth: 1 });

const draw = (shape: IAutoMovieModelShape, issues: ModelIssues): readonly IModelForm[] =>
  issues.take(modelForms({ shape, physical: true }));

/** Reshape a box through rows of the given heights, counting what each row asks for. */
function reshape(heights: readonly number[], refused?: number) {
  const issues: ModelIssues = new ModelIssues();
  const rest: IAutoMovieModelShape = block(1);
  const forms: readonly IModelForm[] = draw(rest, issues);
  let resolved: number = 0;
  let built: number = 0;
  const reshaped: readonly IModelForm[] = reshapeModelForms(
    {
      id: "press", part: "pad", by: { of: "u" },
      // Every row states a shape of its own, equal in content where its height is.
      rows: heights.map((height, at) => ({ at, shape: block(height) })),
    },
    rest,
    forms,
    ["formings", 0],
    issues,
    (shape) => {
      ++resolved;
      return shape;
    },
    (shape) => {
      ++built;
      if (shape.type === "box" && shape.height === refused) throw new RangeError("No drawing of this height");
      return draw(shape, issues);
    },
  );
  return { issues, reshaped, resolved, built };
}

test("rows of equal content share one match and one drawing, in any order", (): void => {
  for (const heights of [[1, 2, 2, 2], [2, 1, 2, 1, 2, 1], [1, 2, 1, 2, 1, 2, 1, 2]]) {
    const { issues, reshaped, resolved, built } = reshape(heights);
    assert.deepEqual(issues.errors, []);
    assert.equal(reshaped.length, 1);
    assert.deepEqual([resolved, built], [2, 2], `${heights}`);
  }
});

test("a drawing that is refused is told at each row that states it", (): void => {
  const { issues, built } = reshape([2, 3, 3], 3);
  assert.deepEqual(
    issues.errors.map(({ segments }) => segments.join(".")),
    ["formings.0.rows.1.shape", "formings.0.rows.2.shape"],
  );
  assert.equal(built, 3);
});

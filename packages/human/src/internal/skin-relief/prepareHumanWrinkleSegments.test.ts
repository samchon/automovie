import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanTestFace } from "../test/appearance/placeHumanTestFace";
import type { IHumanWrinkleCurve } from "./IHumanWrinkleCurve";
import { layHumanWrinkleCurves } from "./layHumanWrinkleCurves";
import { prepareHumanWrinkleSegments } from "./prepareHumanWrinkleSegments";

test("the blended place along a crease retains both segments across a grid edge", () => {
  const curve: IHumanWrinkleCurve = {
    ...layHumanWrinkleCurves(placeHumanTestFace(1, 1, 1600), 7)[0]!,
    points: Float64Array.of(0, 0, 0.9, 0, 8, 0),
    along: Float64Array.of(0, 0.9, 8),
    length: 8,
    low: [-1, -1],
    high: [9, 1],
    reach: 1,
  };
  const sample = prepareHumanWrinkleSegments([curve], 2.4);
  // At x=2 the first segment is 1.1 mm away. It still contributes
  // to the blend with the second, which passes through the sample.
  for (const x of [1.99, 2, 2.01]) assert.deepEqual(sample(x, 0), [0, 0, 0, 1]);
  assert.deepEqual(sample(8, 0), [0, 1]);
  assert.equal(sample(-2, 0), undefined);
  assert.equal(sample(0, 3), undefined);
  assert.equal(prepareHumanWrinkleSegments([], 2.4)(0, 0), undefined);
});

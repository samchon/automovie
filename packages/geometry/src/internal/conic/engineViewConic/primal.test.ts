import assert from "node:assert/strict";
import { test } from "vitest";

import { AD } from "../engineConicFieldJet/AD";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "../engineConicPreparation/curvatures";
import { geometry } from "../engineConicPreparation/geometry";
import { source } from "../engineConicPreparation/source";
import { primal } from "./primal";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";

const extents: number[] = [3, 2, 4, 1];
const shoulders: number[] = [0.2, 0.4, 0.6, 0.3];
const station = (value: number): IAutoMovieConicFieldJet.IJet => [value, 1, 0, 0, 0, 0];

test("projects every quarter of a source curve to its values", (): void => {
  const projected = primal(AD, source(extents.map(station), shoulders.map(station)));
  const numeric = geometry(NUMBER, extents, shoulders, curvatures(NUMBER, extents, shoulders));
  assert.equal(projected.failure, null);
  projected.quarters.forEach((arc, q) => {
    const expected = numeric.quarters[q]!;
    assert.deepEqual(arc.extents, expected.extents);
    assert.equal(arc.shoulder, expected.shoulder);
    assert.equal(arc.start === null, expected.start === null);
    assert.equal(arc.end === null, expected.end === null);
    for (let i: number = 0; i < 2; i++) {
      assert.ok(Math.abs(arc.guides[i]! - expected.guides[i]!) <= 1e-15 * Math.abs(expected.guides[i]!));
      assert.ok(Math.abs(arc.curvatures[i]! - expected.curvatures[i]!) <= 1e-15 * expected.curvatures[i]!);
    }
  });
});

test("keeps a failure and its empty quarters", (): void => {
  assert.deepEqual(primal(NUMBER, { quarters: [], failure: "refused" }), { quarters: [], failure: "refused" });
});

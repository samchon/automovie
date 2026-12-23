import assert from "node:assert/strict";
import { test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "./curvatures";
import { geometry } from "./geometry";
import { source } from "./source";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";

const constant = (value: number): IAutoMovieConicFieldJet.IJet => [value, 0, 0, 0, 0, 0];
const extents: number[] = [3, 2, 4, 1];
const shoulders: number[] = [0.2, 0.4, 0.6, 0.3];

function guide(first: number): number {
  const local: number[] = [first, ...extents.slice(1)];
  const curve = geometry(NUMBER, local, shoulders, curvatures(NUMBER, local, shoulders));
  return curve.quarters[0]!.guides[0];
}

test("prepares the numeric curve's primal values in source algebra", (): void => {
  const curve = source(extents.map(constant), shoulders.map(constant));
  const numeric = geometry(NUMBER, extents, shoulders, curvatures(NUMBER, extents, shoulders));
  assert.equal(curve.failure, null);
  assert.equal(curve.quarters.length, 4);
  for (let q: number = 0; q < 4; q++) {
    assert.equal(curve.quarters[q]!.guides[0][0], numeric.quarters[q]!.guides[0]);
    assert.equal(curve.quarters[q]!.guides[1][0], numeric.quarters[q]!.guides[1]);
    assert.equal(curve.quarters[q]!.start === null, numeric.quarters[q]!.start === null);
    assert.equal(curve.quarters[q]!.end === null, numeric.quarters[q]!.end === null);
  }
});

test("carries the station derivative of a guide", (): void => {
  const curve = source(
    [[3, 1, 0, 0, 0, 0], ...extents.slice(1).map(constant)],
    shoulders.map(constant),
  );
  const h: number = 1e-5;
  const slope: number = (guide(3 + h) - guide(3 - h)) / (2 * h);
  assert.ok(Math.abs(curve.quarters[0]!.guides[0][1] - slope) < 1e-7, `${curve.quarters[0]!.guides[0][1]} vs ${slope}`);
});

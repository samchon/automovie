import assert from "node:assert/strict";
import { test } from "vitest";

import { AD } from "../engineConicFieldJet/AD";
import { prepare } from "../engineConicHermite/prepare";
import { projectedPatch } from "../engineViewConic/projectedPatch";
import { patchMatches } from "./patchMatches";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";

const jet = (value: number): IAutoMovieConicFieldJet.IJet => [value, 0.5, 0, 0, 0, 0];

function source() {
  const made = prepare(AD, jet(2), jet(3), jet(0.5), jet(0.05));
  if (!made.success || made.value === null) throw new Error("no end");
  return made.value;
}

test("matches a source patch to its own numeric projection", (): void => {
  const patch = source();
  assert.equal(patchMatches(patch, projectedPatch(AD, patch)), true);
  assert.equal(patchMatches(null, null), true);
});

test("refuses one-sided absence and any changed value", (): void => {
  const patch = source();
  const numeric = projectedPatch(AD, patch)!;
  assert.equal(patchMatches(patch, null), false);
  assert.equal(patchMatches(null, numeric), false);
  assert.equal(patchMatches(patch, { ...numeric, angle: numeric.angle + 1e-12 }), false);
  assert.equal(patchMatches(patch, { ...numeric, height: numeric.height * 2 }), false);
  assert.equal(patchMatches(patch, { ...numeric, weights: [1, numeric.weights[1]! * 2, numeric.weights[2]!, 1] }), false);
  assert.equal(patchMatches(patch, { ...numeric, points: [...numeric.points.slice(0, 3), [1, 1 + 1e-12]] }), false);
});

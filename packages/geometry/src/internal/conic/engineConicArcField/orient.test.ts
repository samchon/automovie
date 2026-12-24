import assert from "node:assert/strict";
import { test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { orient } from "./orient";
import type { IAutoMovieConicArcField } from "../../../geometry/curve/IAutoMovieConicArcField";

test("reflects a reversed reading across the diagonal and restores it on a second reflection", (): void => {
  const geometry: IAutoMovieConicArcField.IGeometry<number> = { point: [3, 1], tangent: [-0.6, 0.8] };
  assert.equal(orient(NUMBER, geometry, false), geometry);
  const reflected: IAutoMovieConicArcField.IGeometry<number> = orient(NUMBER, geometry, true);
  // Swapping x and y reverses the travel, so the swapped tangent changes sign.
  assert.deepEqual(reflected, { point: [1, 3], tangent: [-0.8, 0.6] });
  assert.deepEqual(orient(NUMBER, reflected, true), geometry);
});

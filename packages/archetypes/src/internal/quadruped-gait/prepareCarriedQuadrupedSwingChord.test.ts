import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareCarriedQuadrupedSwingChord } from "./prepareCarriedQuadrupedSwingChord";

// Two quarter-turn frames and one blend: under 64 rounding steps at horizontal magnitudes up to 20.
const ROUNDING: number = 64 * 20 * Number.EPSILON;
const RELEASED: IAutoMovieTransform = {
  translation: { x: 1, y: 2, z: 0 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};
const TOUCHED: IAutoMovieTransform = {
  translation: { x: -2, y: 3, z: 5 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
// The body has since moved to (10, 100, 20), still turned a quarter.
const CURRENT: IAutoMovieTransform = { ...RELEASED, translation: { x: 10, y: 100, z: 20 } };
const LIFT: IAutoMovieVector3 = { x: 3, y: 5, z: -1 };
const LAND: IAutoMovieVector3 = { x: -1, y: 7, z: 2 };

test("carries the body-frame midpoint with the moving body while keeping the world chord's height", (): void => {
  // The footholds are (1, 3, 2) in the release frame and (1, 4, -3) in the landing frame.
  const carried = prepareCarriedQuadrupedSwingChord(LIFT, RELEASED, LAND, TOUCHED);
  assert.ok(vclose(carried(CURRENT, 1 / 2), { x: 19 / 2, y: 6, z: 19 }, ROUNDING));
});

test("weights the body path by root two less a half at a quarter and settles on both footholds", (): void => {
  const carried = prepareCarriedQuadrupedSwingChord(LIFT, RELEASED, LAND, TOUCHED);
  const weight: number = Math.SQRT2 - 1 / 2;
  assert.ok(vclose(carried(CURRENT, 1 / 4), { x: 2 + weight * (35 / 4), y: 11 / 2, z: -1 / 4 + weight * (77 / 4) }, ROUNDING));
  assert.ok(vclose(carried(CURRENT, 0), LIFT, ROUNDING));
  assert.ok(vclose(carried(CURRENT, 1), LAND, ROUNDING));
});

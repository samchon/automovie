import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isLevelFlightSupport } from "./isLevelFlightSupport";

// A frame tilted about +X by an angle turns its up axis to cos(angle).
function tilted(degrees: number): IAutoMovieRigidTransform {
  const half: number = (degrees * Math.PI) / 360;
  return { position: { x: 0, y: 0, z: 0 }, rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) } };
}

test("admits a support tilted within the refinement angle and refuses a steeper one", () => {
  const limit: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE;
  assert.equal(isLevelFlightSupport(tilted(0)), true);
  assert.equal(isLevelFlightSupport(tilted(limit / 2)), true);
  assert.equal(isLevelFlightSupport(tilted(-limit / 2)), true);
  assert.equal(isLevelFlightSupport(tilted(limit * 2)), false);
  assert.equal(isLevelFlightSupport(tilted(180)), false);
});

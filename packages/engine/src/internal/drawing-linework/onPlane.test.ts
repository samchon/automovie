import type { IAutoMovieDrawingFrame } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { onPlane } from "./onPlane";

const FRAME: IAutoMovieDrawingFrame = {
  origin: { x: 0, y: 0, z: 0 },
  right: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
  normal: { x: 0, y: 0, z: 1 },
};

void test("counts a point within the drawing tolerance of the plane as on it", (): void => {
  assert.equal(onPlane(FRAME, { x: 4, y: 5, z: 0 }), true);
  assert.equal(onPlane(FRAME, { x: 4, y: 5, z: -1e-9 }), true);
  assert.equal(onPlane(FRAME, { x: 4, y: 5, z: 2e-9 }), false);
});

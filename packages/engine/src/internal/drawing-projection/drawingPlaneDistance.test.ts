import type { IAutoMovieDrawingFrame } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingPlaneDistance } from "./drawingPlaneDistance";

const FRAME: IAutoMovieDrawingFrame = {
  origin: { x: 0, y: 1.5, z: 0 },
  right: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 0, z: -1 },
  normal: { x: 0, y: 1, z: 0 },
};

void test("measures the signed distance along the frame normal", (): void => {
  assert.equal(drawingPlaneDistance(FRAME, { x: 7, y: 4, z: -2 }), 2.5);
  assert.equal(drawingPlaneDistance(FRAME, { x: 0, y: 0, z: 0 }), -1.5);
  assert.equal(drawingPlaneDistance(FRAME, { x: 3, y: 1.5, z: 9 }), 0);
});

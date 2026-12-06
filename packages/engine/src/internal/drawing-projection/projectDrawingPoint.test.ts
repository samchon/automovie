import type { IAutoMovieDrawingFrame } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { projectDrawingPoint } from "./projectDrawingPoint";

void test("reads a world point's offset from the frame origin along right and up", (): void => {
  const frame = {
    origin: { x: 1, y: 1, z: 1 },
    right: { x: 1, y: 0, z: 0 },
    up: { x: 0, y: 1, z: 0 },
  } as IAutoMovieDrawingFrame;
  assert.deepEqual(projectDrawingPoint(frame, { x: 3, y: 4, z: 9 }), { x: 2, y: 3 });
});

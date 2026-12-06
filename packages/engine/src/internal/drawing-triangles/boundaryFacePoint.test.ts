import type { IAutoMovieBoundaryFace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { boundaryFacePoint } from "./boundaryFacePoint";

void test("places a face-local point and depth from the face origin", (): void => {
  const face = { origin: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as IAutoMovieBoundaryFace;
  assert.deepEqual(boundaryFacePoint(face, { x: 1, y: 1 }, 2), { x: 2, y: 3, z: 5 });
  assert.deepEqual(boundaryFacePoint(face, { x: 1, y: 1 }), { x: 2, y: 3, z: 3 });
});

import type { IAutoMovieBoundaryFace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { placeOnFace } from "./placeOnFace";

void test("places a face-local plan point in the world on the face plane", (): void => {
  const face = { origin: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as IAutoMovieBoundaryFace;
  assert.deepEqual(placeOnFace(face, { x: 2, y: -1 }), { x: 3, y: 1, z: 3 });
});

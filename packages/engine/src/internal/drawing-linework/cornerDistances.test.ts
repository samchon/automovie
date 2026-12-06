import type { IAutoMovieDrawingFrame } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { cornerDistances } from "./cornerDistances";

const FRAME = { origin: { x: 0, y: 0, z: 1 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 0, z: 1 } } as IAutoMovieDrawingFrame;

void test("yields every corner's signed distance from the cut plane, triangle by triangle", (): void => {
  const triangles = [
    { a: { x: 0, y: 0, z: 1 }, b: { x: 5, y: 0, z: 3 }, c: { x: 0, y: 5, z: -1 } },
    { a: { x: 0, y: 0, z: 0 }, b: { x: 1, y: 0, z: 0 }, c: { x: 0, y: 1, z: 2 } },
  ];
  assert.deepEqual([...cornerDistances(FRAME, triangles)], [0, 2, -2, -1, -1, 1]);
  assert.deepEqual([...cornerDistances(FRAME, [])], []);
});

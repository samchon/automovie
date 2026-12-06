import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { passageSlabFaces } from "./passageSlabFaces";

const TOP: IAutoMovieVector3[] = [
  { x: -0.5, y: 1, z: 0 },
  { x: -0.5, y: 1.5, z: 2 },
  { x: 0.5, y: 1.5, z: 2 },
  { x: 0.5, y: 1, z: 0 },
];

test("hangs the bottom cap the slab depth below each top corner, in reverse winding", (): void => {
  const faces: IAutoMovieVector3[][] = passageSlabFaces(TOP, 0.25, undefined);
  assert.equal(faces.length, 2 + TOP.length);
  assert.deepEqual(faces[0], TOP);
  assert.deepEqual(faces[1], [
    { x: 0.5, y: 0.75, z: 0 },
    { x: 0.5, y: 1.25, z: 2 },
    { x: -0.5, y: 1.25, z: 2 },
    { x: -0.5, y: 0.75, z: 0 },
  ]);
});

test("rests the bottom cap on a given floor height", (): void => {
  const faces: IAutoMovieVector3[][] = passageSlabFaces(TOP, 0.25, 0);
  assert.deepEqual(
    faces[1]?.map((p: IAutoMovieVector3): number => p.y),
    [0, 0, 0, 0],
  );
});

test("closes each side with a top edge and the bottom edge beneath it", (): void => {
  const faces: IAutoMovieVector3[][] = passageSlabFaces(TOP, 0.25, undefined);
  assert.deepEqual(faces[2], [
    { x: -0.5, y: 1, z: 0 },
    { x: -0.5, y: 0.75, z: 0 },
    { x: -0.5, y: 1.25, z: 2 },
    { x: -0.5, y: 1.5, z: 2 },
  ]);
  assert.deepEqual(faces[5], [
    { x: 0.5, y: 1, z: 0 },
    { x: 0.5, y: 0.75, z: 0 },
    { x: -0.5, y: 0.75, z: 0 },
    { x: -0.5, y: 1, z: 0 },
  ]);
});

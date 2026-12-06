import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import { prepareHumanMaterialContactLocal } from "./prepareHumanMaterialContactLocal";
import { prepareHumanMaterialContactPoint } from "./prepareHumanMaterialContactPoint";
import { prepareHumanMaterialContactWorld } from "./prepareHumanMaterialContactWorld";

const FACE: IHumanMaterialContactFace = {
  frame: {
    position: { x: 10, y: 20, z: 30 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
  },
  outline: [
    { x: 0, y: 0, z: 0 },
    { x: 2, y: 0, z: 0 },
    { x: 2, y: 0, z: 1 },
    { x: 1, y: 0, z: 1 },
    { x: 1, y: 0, z: 2 },
    { x: 0, y: 0, z: 2 },
  ],
};

test("places a face-local point by turning it before translating it", () => {
  const world = prepareHumanMaterialContactWorld(FACE);
  assert.deepEqual(world({ x: 1, y: 2, z: 3 }), { x: 9, y: 18, z: 33 });
});

test("reads a world point relative to the face's origin and normal", () => {
  const local = prepareHumanMaterialContactLocal(FACE);
  assert.deepEqual(local({ x: 8, y: 17, z: 34 }), { x: 2, y: 3, z: 4 });
});

test("projects probes on both sides of a finite face, including its edge", () => {
  const project = prepareHumanMaterialContactPoint(FACE);
  assert.deepEqual(project({ x: 9.5, y: 19.75, z: 31.5 }), {
    point: { x: 0.5, y: 0, z: 1.5 },
    clearance: 0.25,
  });
  assert.deepEqual(project({ x: 9, y: 20.5, z: 31.75 }), {
    point: { x: 1, y: 0, z: 1.75 },
    clearance: -0.5,
  });
  // The missing corner lies inside the bounding box but outside the face.
  const notch: IAutoMovieVector3 = { x: 8.5, y: 20, z: 31.5 };
  assert.equal(project(notch), undefined);
});

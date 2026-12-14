import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { notchedMaterialContactFace } from "../../test/motions/notchedMaterialContactFace";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import { prepareHumanMaterialContactPoint } from "./prepareHumanMaterialContactPoint";

const face: IHumanMaterialContactFace = {
  frame: { position: { x: 1, y: 0.75, z: 0 }, rotation: AutoMovieCoreQuaternion.identity() },
  outline: [
    { x: -0.5, y: 0, z: -0.25 },
    { x: 0.5, y: 0, z: -0.25 },
    { x: 0.5, y: 0, z: 0.25 },
    { x: -0.5, y: 0, z: 0.25 },
  ],
};
const point = prepareHumanMaterialContactPoint(face);

test("projects a point over the outline onto the face, its height above it as the clearance", () => {
  const projected = point({ x: 1.2, y: 0.8, z: 0.1 })!;
  assert.ok(vclose(projected.point, { x: 0.2, y: 0, z: 0.1 }, 1e-12));
  assert.ok(nclose(projected.clearance, 0.05, 1e-12));
});

test("counts a point on an edge as inside and one beyond it as outside", () => {
  assert.ok(point({ x: 1.5, y: 0.7, z: 0 }) !== undefined);
  assert.equal(point({ x: 1.6, y: 0.8, z: 0 }), undefined);
  assert.equal(point({ x: 1, y: 0.8, z: -0.3 }), undefined);
});

test("projects probes on both sides of a finite face, including its edge", () => {
  const project = prepareHumanMaterialContactPoint(notchedMaterialContactFace);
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

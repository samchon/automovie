import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import { prepareHumanMaterialContactPoint } from "./prepareHumanMaterialContactPoint";

const face = {
  frame: { position: { x: 1, y: 0.75, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() },
  outline: [
    { x: -0.5, y: 0, z: -0.25 },
    { x: 0.5, y: 0, z: -0.25 },
    { x: 0.5, y: 0, z: 0.25 },
    { x: -0.5, y: 0, z: 0.25 },
  ],
} as unknown as IHumanMaterialContactFace;
const point = prepareHumanMaterialContactPoint(face);

test("projects a point over the outline onto the face, its height above it as the clearance", () => {
  assert.deepEqual(point({ x: 1.2, y: 0.8, z: 0.1 }), { point: { x: 0.2, y: 0, z: 0.1 }, clearance: 0.8 - 0.75 });
});

test("counts a point on an edge as inside and one beyond it as outside", () => {
  assert.ok(point({ x: 1.5, y: 0.7, z: 0 }) !== undefined);
  assert.equal(point({ x: 1.6, y: 0.8, z: 0 }), undefined);
  assert.equal(point({ x: 1, y: 0.8, z: -0.3 }), undefined);
});

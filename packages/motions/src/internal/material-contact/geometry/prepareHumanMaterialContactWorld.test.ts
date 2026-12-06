import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import type { IHumanMaterialContactFace } from "./IHumanMaterialContactFace";
import { prepareHumanMaterialContactLocal } from "./prepareHumanMaterialContactLocal";
import { prepareHumanMaterialContactWorld } from "./prepareHumanMaterialContactWorld";

const face = {
  frame: { position: { x: 1, y: 0.45, z: -1 }, rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) },
} as IHumanMaterialContactFace;

test("places a face point in the world by the face's frame", () => {
  // A quarter turn about +Y takes the face's +Z to world +X.
  assert.ok(vclose(prepareHumanMaterialContactWorld(face)({ x: 0, y: 0, z: 0.2 }), { x: 1.2, y: 0.45, z: -1 }, 1e-12));
});

test("inverts the face's local reading", () => {
  const point = { x: 0.3, y: 0.7, z: 0.1 };
  const world = prepareHumanMaterialContactWorld(face);
  assert.ok(vclose(world(prepareHumanMaterialContactLocal(face)(point)), point, 1e-12));
});

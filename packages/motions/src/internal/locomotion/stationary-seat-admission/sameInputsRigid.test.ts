import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameInputsRigid } from "./sameInputsRigid";

const RIGID: IAutoMovieRigidTransform = {
  position: { x: 1, y: 0, z: -2 },
  rotation: { x: 0, y: 0.6, z: 0, w: 0.8 },
};

test("matches a rigid transform with the same position and rotation", () => {
  assert.equal(
    sameInputsRigid(RIGID, { position: { ...RIGID.position }, rotation: { ...RIGID.rotation } }),
    true,
  );
});

test("tells apart a rigid transform by its position or its rotation", () => {
  assert.equal(sameInputsRigid(RIGID, { ...RIGID, position: { x: 1, y: 0, z: -2.5 } }), false);
  assert.equal(sameInputsRigid(RIGID, { ...RIGID, rotation: { x: 0, y: -0.6, z: 0, w: -0.8 } }), false);
});

import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameInputsQuaternion } from "./sameInputsQuaternion";

const Q: IAutoMovieQuaternion = { x: 0, y: 0.6, z: 0, w: 0.8 };

test("matches a quaternion component by component", () => {
  assert.equal(sameInputsQuaternion(Q, { ...Q }), true);
  assert.equal(sameInputsQuaternion({ x: NaN, y: 0, z: 0, w: 1 }, { x: NaN, y: 0, z: 0, w: 1 }), true);
});

test("tells apart the same rotation written another way", () => {
  assert.equal(sameInputsQuaternion(Q, { x: -0, y: -0.6, z: -0, w: -0.8 }), false);
  assert.equal(sameInputsQuaternion(Q, { ...Q, x: -0 }), false);
  assert.equal(sameInputsQuaternion(Q, { ...Q, w: 0.81 }), false);
});

import type { IAutoMovieQuaternion } from "@automovie/interface";

import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareEffectorRotation } from "./prepareEffectorRotation";

const S = Math.SQRT1_2;
// Quarter turns about +X, +Y and +Z.
const X: IAutoMovieQuaternion = { x: S, y: 0, z: 0, w: S };
const Y: IAutoMovieQuaternion = { x: 0, y: S, z: 0, w: S };
const Z: IAutoMovieQuaternion = { x: 0, y: 0, z: S, w: S };

function multiply(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  };
}

describe("prepareEffectorRotation", () => {
  const rotation = prepareEffectorRotation({ effectorBaseRotation: Y });
  const lower = { worldPosition: { x: 0, y: 0, z: 0 }, worldRotation: X };

  test("composes the lower bone, the fixed base and the end articulation in order", () => {
    assert.ok(qclose(rotation({ lower, endArticulation: Z }), multiply(multiply(X, Y), Z), 1e-15));
  });

  test("reads no end articulation as the identity", () => {
    assert.ok(qclose(rotation({ lower, endArticulation: undefined }), multiply(X, Y), 1e-15));
  });
});

import type { AutoMovieVector3Tuple, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkFeatureFrameCreate } from "./humanTrunkFeatureFrameCreate";

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

test("Feature frame is right-handed and orthonormal", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameCreate(
    [1, 2, 3],
    [3, 1, -2],
  );
  for (const v of [f.axis, f.up, f.lateral]) assert.ok(Math.abs(dot(v, v) - 1) < 1e-15);
  assert.ok(Math.abs(dot(f.axis, f.up)) < 1e-15);
  assert.ok(Math.abs(dot(f.axis, f.lateral)) < 1e-15);
  assert.ok(Math.abs(dot(f.up, f.lateral)) < 1e-15);
  // lateral = axis x up.
  const c: AutoMovieVector3Tuple = [
    f.axis[1] * f.up[2] - f.axis[2] * f.up[1],
    f.axis[2] * f.up[0] - f.axis[0] * f.up[2],
    f.axis[0] * f.up[1] - f.axis[1] * f.up[0],
  ];
  for (let k: number = 0; k < 3; k++) assert.ok(Math.abs(c[k]! - f.lateral[k]!) < 1e-15);
});

test("Feature frame's up is the hint with its axial part removed", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameCreate(
    [0, 0, 0],
    [2, 2, 0],
  );
  const h: number = Math.SQRT1_2;
  for (const [k, v] of [h, h, 0].entries()) assert.ok(Math.abs(f.axis[k]! - v) < 1e-15);
  for (const [k, v] of [-h, h, 0].entries()) assert.ok(Math.abs(f.up[k]! - v) < 1e-15);
});

test("Feature frame of a forward axis is the body's own axes", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameCreate(
    [5, 6, 7],
    [4, 0, 0],
  );
  assert.deepEqual(f.axis, [1, 0, 0]);
  assert.deepEqual(f.up, [0, 1, 0]);
  assert.deepEqual(f.lateral, [0, 0, 1]);
  assert.deepEqual(f.origin, [5, 6, 7]);
});

test("Feature frame of a zero axis keeps zero directions", () => {
  const f: IAutoMovieHumanTrunkFeatureFrame.IFrame = humanTrunkFeatureFrameCreate(
    [0, 0, 0],
    [0, 0, 0],
  );
  assert.deepEqual(f.axis, [0, 0, 0]);
  assert.deepEqual(f.up, [0, 1, 0]);
});

import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { groundFitOrientation } from "./groundFitOrientation";

function rotate(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

describe("groundFitOrientation", () => {
  test("is the plan heading on level ground", () => {
    const q = groundFitOrientation(90, { x: 0, y: 1, z: 0 });
    const forward = rotate(q, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(forward.x - 1) < 1e-12 && Math.abs(forward.z) < 1e-12);
  });
  test("carries +Y onto the normal and keeps +Z in the heading's vertical plane", () => {
    const n: number = Math.hypot(0.3, 1, -0.2);
    const normal = { x: 0.3 / n, y: 1 / n, z: -0.2 / n };
    const q = groundFitOrientation(30, { x: 0.6, y: 2, z: -0.4 });
    const up = rotate(q, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(up.x - normal.x) < 1e-12 && Math.abs(up.y - normal.y) < 1e-12 && Math.abs(up.z - normal.z) < 1e-12);
    const forward = rotate(q, { x: 0, y: 0, z: 1 });
    const h: number = Math.PI / 6;
    assert.ok(Math.abs(forward.x * Math.cos(h) - forward.z * Math.sin(h)) < 1e-12);
    assert.ok(forward.x * Math.sin(h) + forward.z * Math.cos(h) > 0);
  });
  test("refuses a normal that does not point up", () => {
    assert.throws(() => groundFitOrientation(0, { x: 1, y: 0, z: 0 }), RangeError);
    assert.throws(() => groundFitOrientation(0, { x: 0, y: -1, z: 0 }), RangeError);
  });
  test("refuses a normal too steep for the in-plane rise", () => {
    assert.throws(() => groundFitOrientation(0, { x: 1, y: 2 ** -1074, z: 0 }), RangeError);
  });
});

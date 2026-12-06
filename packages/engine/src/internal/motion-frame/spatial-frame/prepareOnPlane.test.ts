import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareOnPlane } from "./prepareOnPlane";

/** v + 2 w (q × v) + 2 q × (q × v). */
function rotate(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const cx: number = q.y * v.z - q.z * v.y;
  const cy: number = q.z * v.x - q.x * v.z;
  const cz: number = q.x * v.y - q.y * v.x;
  return {
    x: v.x + 2 * (q.w * cx + q.y * cz - q.z * cy),
    y: v.y + 2 * (q.w * cy + q.z * cx - q.x * cz),
    z: v.z + 2 * (q.w * cz + q.x * cy - q.y * cx),
  };
}

describe("prepareOnPlane", () => {
  test("reduces to the heading's yaw on level ground", () => {
    const q = prepareOnPlane(0.8)({ x: 0, y: 1, z: 0 });
    const sign: number = Math.sign(q.w);
    assert.ok(Math.abs(sign * q.y - Math.sin(0.4)) < 1e-15 && Math.abs(sign * q.w - Math.cos(0.4)) < 1e-15);
  });

  test("raises +Y to a sloped normal and keeps forward's plan heading exactly", () => {
    const normal: IAutoMovieVector3 = { x: 0.36, y: 0.8, z: 0.48 };
    const q = prepareOnPlane(-1.2)(normal);
    const up = rotate(q, { x: 0, y: 1, z: 0 });
    assert.ok(Math.abs(up.x - normal.x) + Math.abs(up.y - normal.y) + Math.abs(up.z - normal.z) < 1e-14);
    const forward = rotate(q, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(Math.atan2(forward.x, forward.z) + 1.2) < 1e-14);
    assert.ok(Math.abs(forward.x * normal.x + forward.y * normal.y + forward.z * normal.z) < 1e-14);
  });
});

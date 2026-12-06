import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { thrustFrame } from "./thrustFrame";

describe("thrustFrame", () => {
  const unit = (v: IAutoMovieVector3): IAutoMovieVector3 => {
    const l: number = Math.hypot(v.x, v.y, v.z);
    return { x: v.x / l, y: v.y / l, z: v.z / l };
  };

  test("points its up axis along the thrust and keeps the position", () => {
    const position = { x: 1, y: 2, z: 3 };
    const force = { x: 2, y: 9, z: -1 };
    const frame = thrustFrame(position, force, { x: 0, y: 0, z: 0 });
    assert.equal(frame.transform.position, position);
    const up = rotateVector(frame.transform.rotation, { x: 0, y: 1, z: 0 });
    const want = unit(force);
    for (const key of ["x", "y", "z"] as const) assert.ok(nclose(up[key], want[key], 1e-14), key);
    assert.deepEqual(frame.angularVelocity, { x: 0, y: 0, z: 0 });
  });

  test("turns the up axis at ω × up for a changing thrust", () => {
    const force = (t: number): IAutoMovieVector3 => ({ x: 1 + 2 * t, y: 9, z: 0.5 - t });
    const derivative = { x: 2, y: 0, z: -1 };
    const at: number = 0.2;
    const { angularVelocity: w } = thrustFrame({ x: 0, y: 0, z: 0 }, force(at), derivative);
    const up = unit(force(at));
    const h: number = 1e-6;
    const ahead = unit(force(at + h));
    const behind = unit(force(at - h));
    const spin = { x: w.y * up.z - w.z * up.y, y: w.z * up.x - w.x * up.z, z: w.x * up.y - w.y * up.x };
    for (const key of ["x", "y", "z"] as const) assert.ok(nclose(spin[key], (ahead[key] - behind[key]) / (2 * h), 1e-8), key);
  });
});

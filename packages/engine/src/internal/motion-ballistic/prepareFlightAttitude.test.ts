import type { IAutoMovieQuaternion } from "@automovie/interface";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFlightAttitude } from "./prepareFlightAttitude";

const S = Math.SQRT1_2;
const moved = (t: number) => ({ position: { x: t, y: 0, z: 0 }, velocity: { x: 1, y: 0, z: 0 } });
// A quarter turn about +X carries local +Y to +Z.
const PITCHED: IAutoMovieQuaternion = { x: S, y: 0, z: 0, w: S };
const Y = { x: 0, y: 1, z: 0 };

describe("prepareFlightAttitude", () => {
  test("keeps the translated reader when no attitude is stated", () => {
    assert.equal(prepareFlightAttitude(moved, undefined, Y, 90), moved);
  });

  test("holds a stated attitude at zero spin", () => {
    const state = prepareFlightAttitude(moved, PITCHED, Y, 0)(2);
    assert.deepEqual(state, { ...moved(2), rotation: PITCHED, angularVelocity: { x: 0, y: 0, z: 0 } });
    assert.notEqual(state.rotation, PITCHED);
  });

  test("spins about the body-local axis at the stated degrees per second", () => {
    const read = prepareFlightAttitude(moved, PITCHED, Y, 90);
    assert.deepEqual(read(0).rotation, PITCHED);
    // One second later the body has turned a quarter about its own +Y after the pitch.
    const local: IAutoMovieQuaternion = { x: 0, y: S, z: 0, w: S };
    const q = PITCHED;
    const want: IAutoMovieQuaternion = {
      w: q.w * local.w - q.x * local.x - q.y * local.y - q.z * local.z,
      x: q.w * local.x + q.x * local.w + q.y * local.z - q.z * local.y,
      y: q.w * local.y - q.x * local.z + q.y * local.w + q.z * local.x,
      z: q.w * local.z + q.x * local.y - q.y * local.x + q.z * local.w,
    };
    assert.ok(qclose(read(1).rotation!, want, 1e-14), JSON.stringify(read(1).rotation));
    // The world angular velocity is the local axis carried by the pitch: +Z at pi/2 rad/s.
    assert.ok(vclose(read(1).angularVelocity!, { x: 0, y: 0, z: Math.PI / 2 }, 1e-15), JSON.stringify(read(1).angularVelocity));
    assert.deepEqual(read(1).position, { x: 1, y: 0, z: 0 });
  });
});

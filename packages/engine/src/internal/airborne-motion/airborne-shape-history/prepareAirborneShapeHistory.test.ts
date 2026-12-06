import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "../../humanoid-rig/BONE_INDEX";
import { BONE_NAMES } from "../../humanoid-rig/BONE_NAMES";
import { prepareAirborneShapeHistory } from "./prepareAirborneShapeHistory";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function counterRotatingHands(omega: number): (t: number) => IAutoMovieResolvedBone[] {
  return (t: number): IAutoMovieResolvedBone[] => {
    const bones = BONE_NAMES.map(
      (bone): IAutoMovieResolvedBone => ({
        bone,
        localRotation: IDENTITY,
        worldPosition: { x: 0, y: 0, z: 0 },
        worldRotation: IDENTITY,
      }),
    );
    const angle = omega * t;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    // Two antipodal 1-kg hands revolving in the XY plane keep CoM at (0, 0, 0) with angular momentum L_z = 2 * omega!
    bones[BONE_INDEX.leftHand] = {
      bone: "leftHand",
      localRotation: IDENTITY,
      worldPosition: { x: c, y: s, z: 0 },
      worldRotation: IDENTITY,
    };
    bones[BONE_INDEX.rightHand] = {
      bone: "rightHand",
      localRotation: IDENTITY,
      worldPosition: { x: -c, y: -s, z: 0 },
      worldRotation: IDENTITY,
    };
    return bones;
  };
}

describe("prepareAirborneShapeHistory", (): void => {
  const model = {
    mass: 2,
    segments: [
      { bone: "leftHand" as const, mass: 1, point: { x: 0, y: 0, z: 0 }, inertia: { x: 0.1, y: 0.1, z: 0.1 }, axes: IDENTITY },
      { bone: "rightHand" as const, mass: 1, point: { x: 0, y: 0, z: 0 }, inertia: { x: 0.1, y: 0.1, z: 0.1 }, axes: IDENTITY },
    ],
  };

  test("marks history native and recovers relative angular momentum both inside and at boundaries of a bounded span", (): void => {
    const history = prepareAirborneShapeHistory(
      model,
      counterRotatingHands(1.5),
      1e-4,
      { start: 0, end: 1 },
    );
    assert.equal(history.native, true);

    // At t = 0.5 and at boundary t = 0, relative L_z = 2 * 1 * 1^2 * 1.5 = 3 kg m^2/s.
    const mid = history(0.5);
    const start = history(0);
    assert.ok(mid.factor !== undefined);
    assert.ok(Math.abs(mid.relative.z - 3) <= 1e-5, `mid.relative.z ${mid.relative.z}`);
    assert.ok(Math.abs(start.relative.z - 3) <= 1e-4, `start.relative.z ${start.relative.z}`);
  });
});

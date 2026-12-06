import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMassModel } from "../../center-of-mass/prepareMassModel";
import { BONE_INDEX } from "../../humanoid-rig/BONE_INDEX";
import { BONE_NAMES } from "../../humanoid-rig/BONE_NAMES";
import { prepareAirborneShapeReduction } from "./prepareAirborneShapeReduction";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function restBones(xA: number, xB: number): IAutoMovieResolvedBone[] {
  const bones = BONE_NAMES.map(
    (bone): IAutoMovieResolvedBone => ({
      bone,
      localRotation: IDENTITY,
      worldPosition: { x: 0, y: 0, z: 0 },
      worldRotation: IDENTITY,
    }),
  );
  bones[BONE_INDEX.leftHand] = {
    bone: "leftHand",
    localRotation: IDENTITY,
    worldPosition: { x: xA, y: 0, z: 0 },
    worldRotation: IDENTITY,
  };
  bones[BONE_INDEX.rightHand] = {
    bone: "rightHand",
    localRotation: IDENTITY,
    worldPosition: { x: xB, y: 0, z: 0 },
    worldRotation: IDENTITY,
  };
  return bones;
}

describe("prepareAirborneShapeReduction", (): void => {
  const rawModel = {
    mass: 2,
    segments: [
      { bone: "leftHand" as const, mass: 1, point: { x: 0, y: 0, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, axes: IDENTITY },
      { bone: "rightHand" as const, mass: 1, point: { x: 0, y: 0, z: 0 }, inertia: { x: 1, y: 1, z: 1 }, axes: IDENTITY },
    ],
  };

  test("agrees between raw and prepared mass models on posed centre, composite inertia tensor, and relative momentum", (): void => {
    const fromRaw = prepareAirborneShapeReduction(rawModel);
    const fromPrepared = prepareAirborneShapeReduction(prepareMassModel(rawModel));

    assert.deepEqual(fromRaw.bones, ["leftHand", "rightHand"]);
    assert.deepEqual(fromPrepared.bones, ["leftHand", "rightHand"]);

    // Two unit-mass point-offset spheres at (-1, 0, 0) and (+1, 0, 0):
    // centre = (0, 0, 0); parallel-axis adds 2 * 1 * 1^2 = 2 to I_yy and I_zz -> diag(2, 4, 4)!
    const bones = restBones(-1, 1);
    const posedRaw = fromRaw.pose(bones);
    const posedPrep = fromPrepared.pose(bones);
    assert.deepEqual(posedRaw.centre, posedPrep.centre);

    const tensorRaw = fromRaw.tensor(posedRaw);
    const tensorPrep = fromPrepared.tensor(posedPrep);
    assert.deepEqual(tensorRaw, [
      [2, 0, 0],
      [0, 4, 0],
      [0, 0, 4],
    ]);
    assert.deepEqual(tensorPrep, tensorRaw);
    fromRaw.admit(tensorRaw);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineBodyPoseFolded } from "../equine-body-placement/IEquineBodyPoseFolded";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import { shiftEquineAirsGoal } from "./shiftEquineAirsGoal";

describe("shiftEquineAirsGoal", (): void => {
  test("moves the trunk and the placed anchors, and leaves folded limbs on the trunk", (): void => {
    const folded: IEquineBodyPoseFolded = {
      kind: "folded",
      chain: [{ x: 0.25, y: 1.25, z: -0.625 }],
      turns: [10, 0, 20, 0],
    };
    const goal: IEquineBodyPoseGoal = {
      trunk: { rotation: { x: 0, y: 0, z: 0, w: 1 }, translation: { x: 0, y: 0.125, z: 0 } },
      limbs: {
        leftFore: { kind: "placed", anchor: { x: 0.25, y: 0, z: 0.625 }, fold: 0.25 },
        rightFore: { kind: "placed", anchor: { x: -0.25, y: 0, z: 0.625 }, fold: 0 },
        leftHind: folded,
        rightHind: folded,
      },
    };
    const moved = shiftEquineAirsGoal(goal, { x: 0.5, y: 0, z: 0.25 });
    assert.deepEqual(moved.trunk.translation, { x: 0.5, y: 0.125, z: 0.25 });
    assert.deepEqual(moved.limbs.leftFore, { kind: "placed", anchor: { x: 0.75, y: 0, z: 0.875 }, fold: 0.25 });
    assert.deepEqual(moved.limbs.rightFore, { kind: "placed", anchor: { x: 0.25, y: 0, z: 0.875 }, fold: 0 });
    assert.equal(moved.limbs.leftHind, folded);
    assert.equal(moved.limbs.rightHind, folded);
  });
});

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shiftEquineAirsState } from "./shiftEquineAirsState";

describe("shiftEquineAirsState", (): void => {
  test("moves the trunk and every anchor by the translation and keeps the trunk's turn", (): void => {
    const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const moved = shiftEquineAirsState(
      {
        trunk: { rotation, translation: { x: 1, y: 1.25, z: 2 } },
        anchors: {
          leftFore: { x: 0.25, y: 0, z: 0.625 },
          rightFore: { x: -0.25, y: 0, z: 0.625 },
          leftHind: { x: 0.25, y: 0, z: -0.625 },
          rightHind: { x: -0.25, y: 0, z: -0.625 },
        },
      },
      { x: 0, y: 0, z: 0.5 },
    );
    assert.equal(moved.trunk.rotation, rotation);
    assert.deepEqual(moved.trunk.translation, { x: 1, y: 1.25, z: 2.5 });
    assert.deepEqual(moved.anchors, {
      leftFore: { x: 0.25, y: 0, z: 1.125 },
      rightFore: { x: -0.25, y: 0, z: 1.125 },
      leftHind: { x: 0.25, y: 0, z: -0.125 },
      rightHind: { x: -0.25, y: 0, z: -0.125 },
    });
  });
});

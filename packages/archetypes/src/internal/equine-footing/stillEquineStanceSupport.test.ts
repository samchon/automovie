import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { stillEquineStanceSupport } from "./stillEquineStanceSupport";

describe("stillEquineStanceSupport", (): void => {
  test("stands the state's trunk over every hoof on its anchor", (): void => {
    const state: IEquineStanceRowsState = {
      trunk: {
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        translation: { x: 0, y: 1.25, z: 0.5 },
      },
      anchors: {
        leftFore: { x: 0.25, y: 0, z: 1 },
        rightFore: { x: -0.25, y: 0, z: 1 },
        leftHind: { x: 0.25, y: 0, z: -0.5 },
        rightHind: { x: -0.25, y: 0, z: -0.5 },
      },
    };
    assert.deepEqual(stillEquineStanceSupport(state), {
      trunk: state.trunk,
      limbs: {
        leftFore: { kind: "placed", anchor: state.anchors.leftFore, fold: 0 },
        rightFore: { kind: "placed", anchor: state.anchors.rightFore, fold: 0 },
        leftHind: { kind: "placed", anchor: state.anchors.leftHind, fold: 0 },
        rightHind: { kind: "placed", anchor: state.anchors.rightHind, fold: 0 },
      },
    });
  });
});

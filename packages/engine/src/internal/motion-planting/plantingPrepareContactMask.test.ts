import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { plantingPrepareContactMask } from "./plantingPrepareContactMask";

describe("plantingPrepareContactMask", () => {
  const foot: number = BONE_INDEX.leftFoot;
  const frame = (y: number) => { const bones: { worldPosition: { x: number; y: number; z: number } }[] = []; bones[foot] = { worldPosition: { x: 0, y, z: 0 } }; return bones; };
  test("marks each sampled frame whose effector is within tolerance of the ground", () => {
    const mask = plantingPrepareContactMask({ effector: "leftFoot", groundAt: () => 0, tolerance: 0.01 } as never);
    assert.deepEqual(mask([frame(0), frame(0.01), frame(0.02), []]), [true, true, false, false]);
  });
  test("refuses a negative tolerance", () => {
    assert.throws(() => plantingPrepareContactMask({ effector: "leftFoot", groundAt: () => 0, tolerance: -1 } as never));
  });
});

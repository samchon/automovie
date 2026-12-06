import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { characterizeRig } from "./characterizeRig";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
function bone(name: string, parent: string | null, y: number, x: number = 0) {
  return { bone: name, parent, rest: { translation: { x, y, z: 0 }, rotation: identity, scale: unit }, constraint: null };
}
function skeleton(id: string, bones: ReturnType<typeof bone>[]) {
  return { id, bones } as never as IAutoMovieSkeleton;
}
const leg = (id: string) => skeleton(id, [bone("hips", null, 1), bone("leftUpperLeg", "hips", -0.1, 0.1), bone("leftLowerLeg", "leftUpperLeg", -0.45), bone("leftFoot", "leftLowerLeg", -0.45)]);

describe("characterizeRig", () => {
  test("maps each slot through the binding or to itself and keeps only its own axes and frames", () => {
    const axes = { primary: { x: 1, y: 0, z: 0 }, secondary: { x: 0, y: 1, z: 0 } } as never;
    const frame = { rotation: identity } as never;
    const rig = characterizeRig({
      skeleton: leg("s"),
      height: 1.7,
      binding: { boneMap: { hips: "Pelvis" } } as never,
      jointAxes: { leftFoot: axes, rightFoot: axes } as never,
      restFrames: { hips: frame } as never,
    } as never);
    assert.deepEqual(rig.boneMap, { hips: "Pelvis", leftUpperLeg: "leftUpperLeg", leftLowerLeg: "leftLowerLeg", leftFoot: "leftFoot" });
    assert.deepEqual(Object.keys(rig.jointAxes), ["leftFoot"]);
    assert.deepEqual(Object.keys(rig.restFrames), ["hips"]);
    assert.equal(rig.skeleton, "s");
    assert.equal(rig.height, 1.7);
  });
});

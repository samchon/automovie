import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import { mirroredOthers } from "./mirroredOthers";

function placed(bone: IAutoMovieMotionHumanColliders.IPlaced["bone"], x: number): IAutoMovieMotionHumanColliders.IPlaced {
  return { bone, pose: { position: { x, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, shapes: [] };
}

const POSE: IHumanArmBase["pose"] = { skeleton: "human", root: null, joints: [] };

describe("mirroredOthers", () => {
  test("reflects the others and adds no absent rests or externals", () => {
    assert.deepStrictEqual(mirroredOthers({ pose: POSE, others: [placed("leftHand", 0.2)] }), {
      others: [{ ...placed("rightHand", -0.2), pose: { position: { x: -0.2, y: 1, z: 0 }, rotation: { x: 0, y: -0, z: -0, w: 1 } } }],
    });
  });

  test("gives a rest that is one of the others that other's very image, and reflects any other rest", () => {
    const shared: IAutoMovieMotionHumanColliders.IPlaced = placed("leftUpperLeg", 0.1);
    const own: IAutoMovieMotionHumanColliders.IPlaced = placed("spine", 0.3);
    const out = mirroredOthers({ pose: POSE, others: [placed("head", 0), shared], rests: [shared, own] });
    assert.equal(out.rests![0], out.others[1]);
    assert.equal(out.rests![1]!.bone, "spine");
    assert.equal(out.rests![1]!.pose.position.x, -0.3);
  });

  test("reflects each external and the bones that press it", () => {
    const external: IAutoMovieMotionHumanColliders.IExternal = {
      subject: "s",
      part: "p",
      pose: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      shapes: [],
      pressed: { bones: ["leftHand"], depth: 0.01 },
    };
    const [out] = mirroredOthers({ pose: POSE, others: [], externals: [external] }).externals!;
    assert.equal(out!.pose.position.x, -1);
    assert.deepStrictEqual(out!.pressed!.bones, ["rightHand"]);
  });
});

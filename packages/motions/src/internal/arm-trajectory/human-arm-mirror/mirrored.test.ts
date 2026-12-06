import type { IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanArmBase } from "../kinematics/IHumanArmBase";
import { mirrored } from "./mirrored";

const POSE: IAutoMoviePose = {
  skeleton: "human",
  root: null,
  joints: [{ bone: "leftHand", flexion: 10, abduction: 20, twist: 30 }],
};

const BASE: IHumanArmBase = {
  pose: POSE,
  others: [],
  tip: { ...POSE, joints: [{ bone: "chest", flexion: 1, abduction: 2, twist: 3 }] },
  restsOwn: ["leftUpperLeg", "spine"],
};

describe("mirrored", () => {
  test("reflects the pose, the tip pose and the own rests", () => {
    const out: IHumanArmBase = mirrored(BASE);
    assert.deepStrictEqual(out.pose.joints, [{ bone: "rightHand", flexion: 10, abduction: 20, twist: 30 }]);
    assert.deepStrictEqual(out.tip!.joints, [{ bone: "chest", flexion: 1, abduction: -2, twist: -3 }]);
    assert.deepStrictEqual(out.restsOwn, ["rightUpperLeg", "spine"]);
    assert.deepStrictEqual(out.others, []);
  });

  test("adds no tip, own rests or arm views the base lacks", () => {
    assert.deepStrictEqual(Object.keys(mirrored({ pose: POSE, others: [] })).sort(), ["others", "pose"]);
  });

  test("reflects each arm's own view in the same arm order, and is its own inverse", () => {
    const base: IHumanArmBase = { ...BASE, arms: [BASE, { pose: POSE, others: [] }] };
    const out: IHumanArmBase = mirrored(base);
    assert.deepStrictEqual(out.arms![0], mirrored(BASE));
    assert.deepStrictEqual(mirrored(out), base);
  });
});

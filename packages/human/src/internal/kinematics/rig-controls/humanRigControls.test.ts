import type {
  IAutoMovieHumanPose,
  IAutoMovieHumanPoseClamp,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanRigControlsBlend } from "./humanRigControlsBlend";
import { humanRigControlsBounds } from "./humanRigControlsBounds";
import { humanRigControlsChain } from "./humanRigControlsChain";
import { humanRigControlsChannel } from "./humanRigControlsChannel";
import { humanRigControlsIsChannel } from "./humanRigControlsIsChannel";
import { humanRigControlsIsJoint } from "./humanRigControlsIsJoint";
import { humanRigControlsJoint } from "./humanRigControlsJoint";
import { humanRigControlsMillimetreBounds } from "./humanRigControlsMillimetreBounds";
import { humanRigControlsReadApplied } from "./humanRigControlsReadApplied";
import { humanRigControlsScalar } from "./humanRigControlsScalar";

describe("rig control admission", () => {
  test("admits exact joint and angle names while keeping jaw travel separate", () => {
    assert.equal(humanRigControlsJoint("leftLowerLeg"), "leftLowerLeg");
    assert.equal(humanRigControlsIsJoint("rightLowerLeg"), true);
    assert.equal(humanRigControlsIsJoint("leftlowerleg"), false);
    assert.throws(
      () => humanRigControlsJoint("leftlowerleg"),
      /Unknown canonical Human joint/,
    );

    assert.equal(
      humanRigControlsChannel("legs.right.knee.rotation"),
      "legs.right.knee.rotation",
    );
    assert.equal(humanRigControlsIsChannel("legs.left.knee.rotation"), true);
    assert.equal(humanRigControlsIsChannel("legs.<side>.knee.rotation"), false);
    assert.equal(humanRigControlsIsChannel("head.jaw.opening"), false);
    assert.throws(
      () => humanRigControlsChannel("head.jaw.opening"),
      /Unknown Human degree channel/,
    );

    // The 18-year model and the adopted lateral range in docs/anatomy/joint-range.md.
    assert.deepEqual(humanRigControlsMillimetreBounds("head.jaw.opening"), {
      minimum: 0,
      maximum: 52.9,
    });
    assert.deepEqual(humanRigControlsMillimetreBounds("head.jaw.lateralExcursion"), {
      minimum: -10.35,
      maximum: 10.35,
    });
  });

  test("scales knee rotation only by the selected knee's flexion up to ninety degrees", () => {
    const pose: IAutoMovieHumanPose = {
      legs: {
        left: { knee: { flexion: 45 } },
        right: { knee: { flexion: 135 } },
      },
    };
    const left = "legs.left.knee.rotation";
    const right = "legs.right.knee.rotation";

    // The nominal -25 to +35 degree interval scales linearly, so 45 degrees halves it.
    assert.deepEqual(humanRigControlsBounds(left), { minimum: -25, maximum: 35 });
    assert.deepEqual(humanRigControlsBounds(left, pose), {
      minimum: -12.5,
      maximum: 17.5,
    });
    assert.deepEqual(humanRigControlsBounds(right, pose), { minimum: -25, maximum: 35 });
    const neutral = humanRigControlsBounds(left, {});
    assert(neutral.minimum === 0 && neutral.maximum === 0);
  });

  test("assigns distal segments to their own chains and returns independent selections", () => {
    const arm = humanRigControlsChain({ region: "arm", side: "right" });
    assert.deepEqual(arm, [
      "arms.right.shoulderGirdle.elevation",
      "arms.right.shoulderGirdle.upwardRotation",
      "arms.right.shoulderGirdle.protraction",
      "arms.right.shoulder.flexion",
      "arms.right.shoulder.abduction",
      "arms.right.shoulder.rotation",
      "arms.right.elbow.flexion",
      "arms.right.forearm.pronation",
    ]);
    assert.deepEqual(humanRigControlsChain({ region: "leg", side: "left" }), [
      "legs.left.hip.flexion",
      "legs.left.hip.abduction",
      "legs.left.hip.rotation",
      "legs.left.knee.flexion",
      "legs.left.knee.rotation",
      "legs.left.ankle.dorsiflexion",
      "legs.left.foot.subtalarInversion",
      "legs.left.foot.midfootSupination",
    ]);
    assert.deepEqual(
      humanRigControlsChain({ region: "toe", side: "left", digit: "hallux" }),
      [
        "legs.left.foot.hallux.mtpFlexion",
        "legs.left.foot.hallux.mtpAbduction",
        "legs.left.foot.hallux.ipFlexion",
      ],
    );
    arm.length = 0;
    assert.equal(humanRigControlsChain({ region: "arm", side: "right" }).length, 8);
  });
});

describe("rig control reads and blending", () => {
  test("reads zero from an omitted intermediate region or terminal field", () => {
    const row = {
      path: "arms.left.elbow.flexion",
      bone: "leftLowerArm",
      parts: ["arms", "left", "elbow", "flexion"],
      minimum: -2.75,
      maximum: 147.3,
    };
    assert.equal(humanRigControlsScalar({}, row), 0);
    assert.equal(humanRigControlsScalar({ arms: { left: { elbow: {} }, right: {} } }, row), 0);
    assert.equal(
      humanRigControlsScalar({ arms: { left: { elbow: { flexion: 32 } }, right: {} } }, row),
      32,
    );
  });

  test("reads a matching clamp and leaves other controls at their authored or neutral values", () => {
    const pose: IAutoMovieHumanPose = {
      head: { jaw: { opening: 60, protrusion: 4 } },
    };
    const opening: IAutoMovieHumanPoseClamp = {
      path: "head.jaw.opening",
      requested: 60,
      applied: 52.9,
    };
    assert.equal(humanRigControlsReadApplied(pose, "head.jaw.opening", [opening]), 52.9);
    assert.equal(humanRigControlsReadApplied(pose, "head.jaw.protrusion", [opening]), 4);
    assert.equal(
      humanRigControlsReadApplied(pose, "legs.right.knee.rotation", [opening]),
      0,
    );
  });

  test("refuses an unrelated stale, unchanged, unknown or duplicate clamp receipt", () => {
    const pose: IAutoMovieHumanPose = { head: { jaw: { opening: 60 } } };
    const receipt: IAutoMovieHumanPoseClamp = {
      path: "head.jaw.opening",
      requested: 60,
      applied: 52.9,
    };
    const invalid: readonly (readonly IAutoMovieHumanPoseClamp[])[] = [
      [{ ...receipt, requested: 59 }],
      [{ ...receipt, applied: 60 }],
      [{ ...receipt, path: "unknown" }],
      [receipt, receipt],
    ];
    for (const receipts of invalid)
      assert.throws(
        () => humanRigControlsReadApplied(pose, "legs.right.knee.rotation", receipts),
        /Inconsistent Human clamp receipt/,
      );
  });

  test("blends angular and millimetre fields from neutral and retains their own sides", () => {
    const from: IAutoMovieHumanPose = {
      arms: { left: { elbow: { flexion: 60 } }, right: {} },
      head: { jaw: { opening: 24 } },
    };
    const to: IAutoMovieHumanPose = {
      arms: { left: {}, right: { elbow: { flexion: 80 } } },
      head: { jaw: { opening: 8 } },
    };
    assert.deepEqual(humanRigControlsBlend(from, to, 0.25), {
      arms: {
        left: { elbow: { flexion: 45 } },
        right: { elbow: { flexion: 20 } },
      },
      head: { jaw: { opening: 20 } },
    });
    assert.equal(humanRigControlsBlend(from, to, 0).arms?.left.elbow?.flexion, 60);
    assert.equal(humanRigControlsBlend(from, to, 1).arms?.right.elbow?.flexion, 80);
    assert.deepEqual(humanRigControlsBlend({}, {}, 0.5), {});
    for (const weight of [-0.1, 1.1])
      assert.throws(() => humanRigControlsBlend(from, to, weight), /closed-unit weight/);
  });
});

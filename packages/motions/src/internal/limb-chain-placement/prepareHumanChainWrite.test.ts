import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { IHumanChainPlaced } from "./IHumanChainPlaced";
import { prepareHumanChain } from "./prepareHumanChain";
import { prepareHumanChainWrite } from "./prepareHumanChainWrite";

describe("prepareHumanChainWrite", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const identity = AutoMovieEngineQuaternion.identity();

  test("decomposes chain rotations to clinical joint angles, strips moved limb goals, and preserves unaffected limb goals", () => {
    const chain = prepareHumanChain(body, ["spine", "chest"]);
    const write = prepareHumanChainWrite(body, chain);
    const armGoal = {
      point: { x: -0.3, y: 1.1, z: 0.3 },
      bend: { x: -0.35, y: 0.95, z: 0.05 },
    };
    const legGoal = {
      point: { x: -0.1, y: 0.08, z: 0 },
      bend: { x: -0.1, y: 0.5, z: 0.15 },
    };
    const posture: IAutoMovieMotionHumanPosture = {
      ...context.entry.posture,
      limbs: {
        rightArm: armGoal,
        rightLeg: legGoal,
      },
    };
    const placed: IHumanChainPlaced = {
      base: [identity, identity],
      parent: { position: context.entry.posture.root, rotation: identity },
      frames: [
        { position: context.entry.posture.root, rotation: identity },
        { position: context.entry.posture.root, rotation: identity },
      ],
      pose: {
        skeleton: body.skeleton.name,
        root: null,
        joints: [
          { bone: "rightUpperArm", flexion: 35, abduction: 12, twist: -8 },
          { bone: "rightLowerArm", flexion: 55, abduction: null, twist: 0 },
        ],
      },
    };

    const written = write(posture, placed, [identity, identity]);
    // Trunk moves rightArm (stripping its goal and copying placed joint angles) while leaving rightLeg's goal intact.
    assert.equal(written.limbs.rightArm, undefined);
    assert.equal(written.limbs.rightLeg, legGoal);
    assert.deepEqual(written.joints.rightUpperArm, [35, 12, -8]);
    assert.deepEqual(written.joints.rightLowerArm, [55, 0, 0]);
    assert.ok(nclose(written.joints.spine![0]!, 0, 1e-9));
    assert.ok(nclose(written.joints.chest![0]!, 0, 1e-9));
  });
});

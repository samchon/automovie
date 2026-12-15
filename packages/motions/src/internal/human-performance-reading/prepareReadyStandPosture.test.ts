import { AutoMovieCoreBoneIndex } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBaseball,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanPerformance } from "../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { prepareBaseballPosition } from "../baseball/prepareBaseballPosition";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareArm as auditArmTangle } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareReadyStandPosture } from "./prepareReadyStandPosture";

describe("prepareReadyStandPosture", () => {
  test("opens an athletic performer in a planted crouched stance free of self-tangle and preserves it across look", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = prepareReadyStandPosture(
      body,
      "athletic",
      "right",
    )({ x: 0, y: 0, z: 0 }, 0);
    const resolved: IAutoMoviePose = prepareResolveHumanPosture(body)(posture).pose;
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(resolved);
    const placed = prepareHumanColliderPlacement(body)(bones);

    // Feet remain planted on the floor, knees bent, trunk pitched forward.
    assert.ok(
      Math.abs(bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition.y - body.measure.ankleHeight) <= 0.015,
    );
    assert.ok(
      Math.abs(bones[AutoMovieCoreBoneIndex.rightFoot]!.worldPosition.y - body.measure.ankleHeight) <= 0.015,
    );
    assert.ok(posture.pitch >= 10);
    const leftKnee = resolved.joints.find((j) => j.bone === "leftLowerLeg");
    assert.ok(leftKnee !== undefined && Math.abs(leftKnee.flexion ?? 0) > 22);
    assert.equal(auditArmTangle(body, "left")(bones, placed), 0);
    assert.equal(auditArmTangle(body, "right")(bones, placed), 0);

    // End-to-end through AutoMovieMotionHumanPerformance + Everyday.look.
    const performer: IAutoMovieMotionHumanPerformer = {
      subject: "player",
      body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      ready: "athletic",
      proficiency: { type: "level", level: "trained" },
    };
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "ready-athletic",
        performers: [performer],
        composition: AutoMovieMotionHumanChain.subject("player").play({
          name: "look",
          template: AutoMovieMotionHumanEveryday.look,
          params: {
            target: { kind: "point", frame: "world", at: { x: 0.6, y: 1.5, z: 2.2 } },
            duration: 0.8,
          },
        }).node,
      });
    assert.deepEqual(take.errors, []);
    const afterLook = take.pose("player")(take.end - 1e-4);
    const afterKnee = afterLook.joints.find((j) => j.bone === "leftLowerLeg");
    assert.ok(afterKnee !== undefined && Math.abs(afterKnee.flexion ?? 0) > 22);
  });

  test("opens a guarded performer with planted feet, raised guard hands, and zero arm tangle", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const posture: IAutoMovieMotionHumanPosture = prepareReadyStandPosture(
      body,
      "guarded",
      "right",
    )({ x: 1, y: 0, z: -0.5 }, 45);
    const resolved: IAutoMoviePose = prepareResolveHumanPosture(body)(posture).pose;
    const bones: IAutoMovieResolvedBones = preparePoseBones(body)(resolved);
    const placed = prepareHumanColliderPlacement(body)(bones);

    const chestY: number = bones[AutoMovieCoreBoneIndex.chest]!.worldPosition.y;
    assert.ok(bones[AutoMovieCoreBoneIndex.leftHand]!.worldPosition.y > chestY);
    assert.ok(bones[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.y > chestY);
    assert.equal(auditArmTangle(body, "left")(bones, placed), 0);
    assert.equal(auditArmTangle(body, "right")(bones, placed), 0);
  });

  test("supports baseball fielding relax: 0 hold-posture and smooth ready interrupts", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const withReturn: IAutoMovieMotionHumanPrepared = requireMotionValue(
      prepareBaseballPosition(
        motionActionContext<IAutoMovieMotionHumanBaseball.IParams>(body, {
          kind: "groundBall",
          hold: 0.4,
        }),
      ),
    );
    const heldReady: IAutoMovieMotionHumanPrepared = requireMotionValue(
      prepareBaseballPosition(
        motionActionContext<IAutoMovieMotionHumanBaseball.IParams>(body, {
          kind: "groundBall",
          hold: 0.4,
          relax: 0,
        }),
      ),
    );
    assert.ok(heldReady.end < withReturn.end);
    assert.ok((heldReady.interrupts.any?.length ?? 0) > 0);
    assert.ok((withReturn.interrupts.any?.length ?? 0) > 0);
  });
});

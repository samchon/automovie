import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { prepareHeld } from "./prepareHeld";

/**
 * `prepareHeld` turns the hand to a requested attitude. A planned carry keeps
 * its admitted forearm twist and lets the wrist take the turn within its own
 * range; an unplanned carry may use the forearm for an axial turn.
 *
 * The average man's right arm hangs at rest, and the request is the hand of
 * a 12-degree wrist flexion turned a further 30 degrees about the
 * elbow-to-wrist axis.
 *
 * Scenarios:
 *
 * 1. On the planned route the forearm keeps its zero angles and the wrist moves
 *    away from neutral.
 * 2. On the default route the same request uses the forearm's twist.
 * 3. A pure turn about the elbow-to-wrist axis leaves the planned arm's wrist
 *    and elbow centres where they were.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the position and orientation obligations for planned and unplanned carries.
 * @evidence contracts/development/testing.md#behavioral-verification Uses one typed stock rig pose, resolves the requested hand orientation from explicit joint angles and calls the held-attitude owner in its planned and default modes.
 * @evidence contracts/development/testing.md#independent-expectations A pure turn around the elbow-to-wrist axis cannot change the arm's endpoints. The planned forearm must retain its known zero twist and the resulting wrist must move away from neutral. The same request can use forearm twist on the default route.
 */
describe("prepareHeld", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const rest: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {
      rightUpperArm: [0, 0, 0],
      rightLowerArm: [0, 0, 0],
      rightHand: [0, 0, 0],
    },
    limbs: {},
  };
  const resolve = prepareResolveHumanPosture(body);
  const readArm = body.poseResolution.prepareBones([
    "rightLowerArm",
    "rightHand",
  ]).map;
  const flexed = readArm(
    resolve({ ...rest, joints: { ...rest.joints, rightHand: [12, 0, 0] } }).pose,
  );
  const wrist: IAutoMovieResolvedBone = flexed[AutoMovieEngineBoneIndex.rightHand]!;
  const elbow: IAutoMovieResolvedBone =
    flexed[AutoMovieEngineBoneIndex.rightLowerArm]!;
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(wrist.worldPosition, elbow.worldPosition),
  );
  const requested: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.prepareAxisAngle(along)(30),
    wrist.worldRotation,
  );
  const planned: IAutoMovieMotionHumanPosture = prepareHeld(
    body,
    "right",
    true,
  )(rest, requested);

  test("keeps the forearm's angles on the planned route and turns the wrist", () => {
    assert.deepEqual(planned.joints.rightLowerArm, rest.joints.rightLowerArm);
    assert.ok(Math.abs(planned.joints.rightHand![0]) > 1);
  });

  test("lets the default route use the forearm's twist", () => {
    const free: IAutoMovieMotionHumanPosture = prepareHeld(body, "right")(
      rest,
      requested,
    );
    assert.ok(Math.abs(free.joints.rightLowerArm![2]) > 1);
  });

  test("leaves the planned arm's wrist and elbow centres in place", () => {
    const placed = readArm(resolve(planned).pose);
    const moved = (bone: "rightHand" | "rightLowerArm", from: IAutoMovieVector3): number =>
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          placed[AutoMovieEngineBoneIndex[bone]]!.worldPosition,
          from,
        ),
      );
    assert.ok(moved("rightHand", wrist.worldPosition) < 1e-9);
    assert.ok(moved("rightLowerArm", elbow.worldPosition) < 1e-9);
  });
});

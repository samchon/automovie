import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareHumanArmTargetOrigin } from "./prepareHumanArmTargetOrigin";

/** Rounding of a rigidly moved point or turn. */
const EPSILON: number = 1e-9;

/** Resolved bones as the origin reads them. */
type Bones = readonly (Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation"> | undefined)[];

/** A body whose surface reads, the hand frame's preparation, are counted. */
function counted(body: IAutoMovieMotionHumanBody): {
  body: IAutoMovieMotionHumanBody;
  reads: () => number;
} {
  let reads: number = 0;
  const surfaces: IAutoMovieMotionHumanBody["surfaces"] = body.surfaces;
  return {
    body: {
      ...body,
      get surfaces(): IAutoMovieMotionHumanBody["surfaces"] {
        ++reads;
        return surfaces;
      },
    },
    reads: () => reads,
  };
}

describe("prepareHumanArmTargetOrigin", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones: Bones = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);

  /** The bones and a frame moved together: turned about up, then shifted. */
  function moved(
    yaw: number,
    shift: IAutoMovieVector3,
    frame: IAutoMovieMotionHumanFrame,
  ): { bones: Bones; frame: IAutoMovieMotionHumanFrame } {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
      x: 0,
      y: 1,
      z: 0,
    })(yaw);
    const place = (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(AutoMovieEngineQuaternion.rotateVector(turn, point), shift);
    return {
      bones: bones.map((bone) =>
        bone === undefined
          ? undefined
          : {
              worldPosition: place(bone.worldPosition),
              worldRotation: AutoMovieEngineQuaternion.multiply(turn, bone.worldRotation),
            },
      ),
      frame: { origin: place(frame.origin), yaw: frame.yaw + yaw },
    };
  }

  for (const side of ["left", "right"] as const)
    test(`${side}: reads the palm and the hand's turn in the floor frame`, () => {
      const origin = prepareHumanArmTargetOrigin(body, side, "palm");
      const hand: number = AutoMovieEngineBoneIndex[`${side}Hand`];
      // At the world's own frame the origin is the palm and the hand's turn.
      const world: IAutoMovieMotionHumanArmTarget.IOrigin = origin(bones, {
        origin: { x: 0, y: 0, z: 0 },
        yaw: 0,
      });
      assert.ok(
        vclose(world.point, prepareFrame(body, side, "palm", "relaxed")(bones).point, EPSILON),
      );
      assert.ok(qclose(world.rotation, bones[hand]!.worldRotation, EPSILON));
      // Moving the performer and its frame together leaves the origin as it was.
      const frame: IAutoMovieMotionHumanFrame = { origin: { x: 0.4, y: 0, z: -0.2 }, yaw: 30 };
      const at: IAutoMovieMotionHumanArmTarget.IOrigin = origin(bones, frame);
      for (const [yaw, shift] of [
        [90, { x: 1, y: 0, z: 2 }],
        [-135, { x: -0.5, y: 0.3, z: 0 }],
      ] as const) {
        const there = moved(yaw, shift, frame);
        const read: IAutoMovieMotionHumanArmTarget.IOrigin = origin(there.bones, there.frame);
        assert.ok(vclose(read.point, at.point, EPSILON));
        assert.ok(qclose(read.rotation, at.rotation, EPSILON));
      }
    });

  test("prepares the hand's surface once for every read", () => {
    const count = counted(body);
    const origin = prepareHumanArmTargetOrigin(count.body, "right", "palm");
    const prepared: number = count.reads();
    for (const yaw of [0, 45, 90])
      origin(bones, { origin: { x: 0, y: 0, z: 0 }, yaw });
    assert.equal(count.reads(), prepared);
  });
});

import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { assert, test } from "../../../../../test/src/support/unit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanArmChainContinued } from "./prepareHumanArmChainContinued";

test("meets a sharp wrist goal at an inserted knot without changing earlier frames", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: body.measure.hipHeight, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const resolve = prepareResolveHumanPosture(body);
  const bones = preparePoseBones(body, ["rightHand"]);
  const origin: IAutoMovieVector3 = wrist(base);
  const bottom: number = 0.05;
  const first: IAutoMovieVector3 = { x: origin.x, y: origin.y + 0.25, z: origin.z + 0.25 };
  const target: IAutoMovieVector3 = { ...first, y: first.y - 0.04 };
  const plain = prepareHumanArmChainContinued(body, 0.2, goalAt, ["right"]);
  const knotted = prepareHumanArmChainContinued(
    body,
    0.2,
    goalAt,
    ["right"],
    undefined,
    [bottom],
  );

  assert.ok(distance(wrist(plain(bottom)), target) > 0.005);
  const held: IAutoMovieVector3 = wrist(knotted(bottom));
  assert.ok(distance(held, target) < 1e-4);
  for (const second of [1 / 30, 0])
    assert.ok(distance(wrist(knotted(second)), wrist(plain(second))) < 1e-6);
  assert.deepEqual(wrist(knotted(bottom)), held);

  function wrist(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
    return bones(resolve(posture).pose)[AutoMovieEngineBoneIndex.rightHand]!
      .worldPosition;
  }

  function goalAt(second: number): IAutoMovieMotionHumanPosture {
    // A 40 mm dip over a 40 ms V puts its lowest point between 30 Hz frames.
    const share: number = Math.max(0, 1 - Math.abs(second - bottom) / 0.02);
    const point: IAutoMovieVector3 = { ...first, y: first.y - 0.04 * share };
    return {
      ...base,
      limbs: {
        rightArm: {
          point,
          bend: { x: point.x - 0.2, y: point.y - 0.2, z: point.z },
        },
      },
    };
  }
});

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

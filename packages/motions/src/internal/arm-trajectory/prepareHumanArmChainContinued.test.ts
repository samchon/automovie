import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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

test("hands the arm back to its authored joints on release, digits on the same clock", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const held: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { leftLowerArm: [80, 0, 0], leftIndexProximal: [10, 0, 0] },
    limbs: {},
  };
  const placed = preparePoseBones(body, ["leftLowerArm", "leftHand"])(
    prepareResolveHumanPosture(body)(held).pose,
  );
  const active: IAutoMovieMotionHumanPosture = {
    ...held,
    limbs: {
      leftArm: {
        point: placed[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
        bend: placed[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition,
      },
    },
  };
  const native: IAutoMovieMotionHumanPosture = {
    ...held,
    joints: { leftLowerArm: [25, 0, 0], leftIndexProximal: [30, 0, 0] },
  };

  // One interval shorter than the regular step holds just these two
  // instants. The elbow is a hinge, so its blend is linear, as are the stored
  // finger angles: 10 and 30 degrees meet at 20 halfway.
  const release: number = 1 / 64;
  const read = prepareHumanArmChainContinued(
    body,
    release,
    (t: number): IAutoMovieMotionHumanPosture => (t < release ? active : native),
    ["left"],
    "angles",
  );
  const first: IAutoMovieMotionHumanPosture = read(0, active);
  const before: IAutoMovieMotionHumanPosture = read(release * (1 - 1e-6), active);
  const last: IAutoMovieMotionHumanPosture = read(release, native);

  // The wrist goal is consumed into the bent held elbow.
  assert.equal(first.limbs.leftArm, undefined);
  assert.ok(first.joints.leftLowerArm![0] > 60);
  // The last interval reaches the authored 25 degree elbow.
  assert.equal(before.limbs.leftArm, undefined);
  assert.ok(Math.abs(before.joints.leftLowerArm![0] - 25) < 1e-3);
  assert.ok(Math.abs(last.joints.leftLowerArm![0] - 25) < 1e-9);
  for (const [t, expected] of [
    [0, 10],
    [release / 2, 20],
    [release, 30],
  ] as const)
    assert.ok(Math.abs(read(t, t < release ? active : native).joints.leftIndexProximal![0] - expected) < 1e-9);
});

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

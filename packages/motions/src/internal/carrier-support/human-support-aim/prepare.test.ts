import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportAim,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareOf } from "../human-support-carry/prepareOf";
import { prepare } from "./prepare";

/** Rounding of a few trigonometric products, degrees and metres. */
const ROUNDING: number = 1e-9;

/** An eye 1.6 m up aiming 10 m ahead along +z, the arms allowed 30 degrees. */
const AIM: IAutoMovieMotionHumanSupportAim.IAim = {
  pivot: { x: 0, y: 1.6, z: 0 },
  target: { x: 0, y: 1.6, z: 10 },
  arms: 30,
};

/** The support's frame at the act's start. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieEngineQuaternion.identity(),
};

/** A carried posture: a free right hand and a left hand held on the chest. */
const POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 1, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {
    rightArm: { point: { x: 1, y: 1.4, z: 0.5 }, bend: { x: 1, y: 1.1, z: 0.2 } },
    leftArm: { point: { x: 1.2, y: 1.3, z: 0.1 }, bend: { x: 1.2, y: 1.1, z: 0 }, on: "chest" },
  },
};

describe("prepare", () => {
  const aimed = prepare(AIM);

  test("turns the free hand about the root and the trunk by the slide's correction", () => {
    // The support slid 1 m right of a target 10 m ahead.
    const slid: IAutoMovieMotionHumanSupportCarry.ICarry = prepareOf(STILL, (t: number) =>
      t === 0 ? STILL : { ...STILL, position: { x: 1, y: 0, z: 0 } },
    )(1);
    const yaw: number = Math.atan2(-1, 10);
    const posture: IAutoMovieMotionHumanPosture = aimed.posture(slid, POSTURE);
    const degrees: number = (yaw * 180) / Math.PI;
    assert.ok(Math.abs(posture.joints.chest![2] - 0.6 * degrees) <= ROUNDING);
    assert.ok(Math.abs(posture.joints.spine![2] - 0.4 * degrees) <= ROUNDING);
    const hand = posture.limbs.rightArm!.point;
    assert.ok(Math.abs(hand.x - (1 + 0.5 * Math.sin(yaw))) <= ROUNDING);
    assert.ok(Math.abs(hand.y - 1.4) <= ROUNDING);
    assert.ok(Math.abs(hand.z - 0.5 * Math.cos(yaw)) <= ROUNDING);
    assert.equal(posture.limbs.leftArm, POSTURE.limbs.leftArm);
  });

  test("admits a still support and refuses a turn past the arms' bound", () => {
    aimed.check(() => POSTURE, prepareOf(STILL, () => STILL), 1);
    const spin = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    assert.throws(
      () =>
        aimed.check(
          () => POSTURE,
          prepareOf(STILL, (t: number) => ({ ...STILL, rotation: spin(150 * t) })),
          1,
        ),
      (error: unknown): boolean => {
        assert.ok(error instanceof AutoMovieMotionHumanRefusal);
        assert.equal(error.kind, "reach");
        assert.equal(error.axis, "target");
        assert.deepEqual(error.feasible, { kind: "range", minimum: -30, maximum: 30, unit: "deg" });
        return true;
      },
    );
  });
});

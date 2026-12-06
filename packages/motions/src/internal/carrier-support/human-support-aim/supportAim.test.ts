import { AutoMovieEngineDefaultHumanoidRom, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanSupportAim,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareOf } from "../human-support-carry/prepareOf";
import { bearing } from "./bearing";
import { prepareCorrection } from "./prepareCorrection";
import { prepareTaken } from "./prepareTaken";
import { turned } from "./turned";
import { twist } from "./twist";
import { twisted } from "./twisted";

/** Rounding of a few trigonometric products, degrees. */
const ROUNDING: number = 1e-9;

/** Degrees per radian. */
const DEGREES: number = 180 / Math.PI;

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

/** A turn about world up. */
const yawRotation = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/** The carry of a support that moved from `STILL` to `to`. */
function carried(to: IAutoMovieRigidTransform): IAutoMovieMotionHumanSupportCarry.ICarry {
  return prepareOf(STILL, (t: number) => (t === 0 ? STILL : to))(1);
}

/** The chest's and the spine's axial ranges. */
const CHEST: IAutoMovieAngleRange = AutoMovieEngineDefaultHumanoidRom.chest!.twist!;
const SPINE: IAutoMovieAngleRange = AutoMovieEngineDefaultHumanoidRom.spine!.twist!;

describe("prepareCorrection", () => {
  const correction = prepareCorrection(AIM);

  test("asks nothing of a still support", () => {
    const still = correction(carried(STILL));
    assert.ok(Math.abs(still.yaw) <= ROUNDING && Math.abs(still.pitch) <= ROUNDING);
  });

  test("turns the line back to the target after the support slides aside", () => {
    // 1 m to the right of a target 10 m ahead.
    const slide = correction(carried({ ...STILL, position: { x: 1, y: 0, z: 0 } }));
    assert.ok(Math.abs(slide.yaw - Math.atan2(-1, 10) * DEGREES) <= ROUNDING);
    assert.ok(Math.abs(slide.pitch) <= ROUNDING);
  });

  test("lowers the line after the support rises", () => {
    const lift = correction(carried({ ...STILL, position: { x: 0, y: 1, z: 0 } }));
    assert.ok(Math.abs(lift.yaw) <= ROUNDING);
    assert.ok(Math.abs(lift.pitch - Math.atan2(-1, 10) * DEGREES) <= ROUNDING);
  });

  test("undoes a turn in place within half a turn either way", () => {
    assert.ok(Math.abs(correction(carried({ ...STILL, rotation: yawRotation(90) })).yaw + 90) <= ROUNDING);
    // A 200-degree turn is undone by 160 degrees the other way, not 200.
    assert.ok(Math.abs(correction(carried({ ...STILL, rotation: yawRotation(200) })).yaw - 160) <= ROUNDING);
    assert.ok(Math.abs(correction(carried({ ...STILL, rotation: yawRotation(-200) })).yaw + 160) <= ROUNDING);
  });

  test("reads the carried pivot once per correction", () => {
    const carry = carried({ ...STILL, position: { x: 1, y: 0, z: 0 } });
    let points: number = 0;
    const counted: IAutoMovieMotionHumanSupportCarry.ICarry = {
      ...carry,
      point: (p: IAutoMovieVector3): IAutoMovieVector3 => {
        ++points;
        return carry.point(p);
      },
    };
    const reads = [counted, counted, counted].map(correction);
    assert.equal(points, 3);
    assert.deepEqual(reads[0], reads[2]);
  });
});

describe("prepareTaken", () => {
  const taken = prepareTaken();
  // The yaw that brings the first of the two joints to its axial bound, the
  // chest taking 0.6 of it and the spine the rest.
  const most: number = Math.min(CHEST.max / 0.6, SPINE.max / 0.4);
  const least: number = Math.max(CHEST.min / 0.6, SPINE.min / 0.4);

  test("takes a yaw inside both twist ranges whole", () => {
    assert.equal(taken({}, 0), 0);
    assert.equal(taken({}, most / 2), most / 2);
    assert.equal(taken({}, least / 2), least / 2);
  });

  test("stops at the first joint's bound on either side", () => {
    assert.equal(taken({}, most + 10), most);
    assert.equal(taken({}, least - 10), least);
  });

  test("takes only the room a held twist leaves", () => {
    // The chest already at its bound leaves no room that way and the whole
    // room the other way.
    const held = { chest: [0, 0, CHEST.max] as [number, number, number] };
    assert.equal(taken(held, 10), 0);
    assert.equal(taken(held, -10), -10);
  });
});

describe("twisted", () => {
  test("adds the chest's and the spine's shares of the yaw and keeps the rest", () => {
    const joints = { chest: [1, 2, 3] as [number, number, number], hips: [4, 5, 6] as [number, number, number] };
    assert.deepEqual(twisted(joints, 10), {
      chest: [1, 2, 9],
      spine: [0, 0, 4],
      hips: [4, 5, 6],
    });
  });

  test("returns the same joints for no yaw", () => {
    const joints = { chest: [1, 2, 3] as [number, number, number] };
    assert.equal(twisted(joints, 0), joints);
  });
});

describe("turned", () => {
  test("sums the pelvis's, spine's and chest's twists, missing joints at zero", () => {
    assert.equal(turned({}), 0);
    assert.equal(turned({ hips: [9, 9, 1], spine: [9, 9, 2], chest: [9, 9, 4], neck: [0, 0, 8] }), 7);
  });
});

describe("bearing", () => {
  test("measures a target's bearing off a floor heading, positive to the left", () => {
    const from: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.equal(bearing(0, from, { x: 0, y: 5, z: 2 }), 0);
    // Facing +z, +x is to the performer's left.
    assert.equal(bearing(0, from, { x: 2, y: 0, z: 0 }), 90);
    // Facing +x after a quarter turn, +z is to the right.
    assert.ok(Math.abs(bearing(90, from, { x: 0, y: 0, z: 2 }) + 90) <= ROUNDING);
  });
});

describe("twist", () => {
  test("returns a joint's stated axial range", () => {
    assert.equal(twist("chest", CHEST), CHEST);
  });

  test("throws when the table gives the joint no twist", () => {
    assert.throws(() => twist("spine", null), /gives the spine no twist/);
    assert.throws(() => twist("chest", undefined), /gives the chest no twist/);
  });
});

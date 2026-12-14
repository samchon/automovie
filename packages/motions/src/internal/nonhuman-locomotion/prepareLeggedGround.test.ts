import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLeggedGround } from "./prepareLeggedGround";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** The rotation of `degrees` about +Y, written in closed form. */
function yaw(degrees: number): IAutoMovieQuaternion {
  const half: number = (degrees * Math.PI) / 360;
  return { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
}

/** Whether two rotations agree, either quaternion sign standing for one. */
function same(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  const dot: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  return Math.abs(Math.abs(dot) - 1) < 1e-12;
}

/** A stance at the plan origin facing `heading` degrees. */
function stance(
  index: number,
  heading: number,
  normal?: IAutoMovieVector3 | null,
): IAutoMovieMotionStride.IStance {
  return {
    index,
    start: index,
    end: index + 0.5,
    position: { x: index, y: 0, z: 0 },
    heading,
    ...(normal === undefined ? {} : { normal }),
  };
}

/** A foot on `index`, planted or `swing` of the way to the next plant. */
function foot(
  index: number,
  heading: number,
  swing: number | null,
): IAutoMovieMotionStride.IFoot {
  return {
    position: { x: index, y: 0, z: 0 },
    heading,
    planted: swing === null,
    stance: index,
    swing: swing ?? 0,
  };
}

const LEVEL: IAutoMovieMotionGround = {
  height: (): number => 0,
  normal: (): IAutoMovieVector3 => UP,
};

describe("prepareLeggedGround", () => {
  test("a ground without normals turns the rest attitude by the foot's heading", () => {
    const rest: IAutoMovieQuaternion = yaw(20);
    for (const ground of [undefined, { height: (): number => 0 }]) {
      const read = prepareLeggedGround(ground, [stance(0, 10)], rest, IDENTITY);
      assert.ok(same(read(foot(0, 70, null)), yaw(90)));
      assert.ok(same(read(foot(0, -20, 0.5)), yaw(0)));
    }
  });

  test("a level plant holds the heading's yaw from touchdown to lift-off", () => {
    const read = prepareLeggedGround(LEVEL, [stance(0, 30)], IDENTITY, IDENTITY);
    assert.ok(same(read(foot(0, 30, null)), yaw(30)));
    // The plant's attitude, not the sampled foot's heading, holds while planted.
    assert.ok(same(read(foot(0, 50, null)), yaw(30)));
  });

  test("a downward sole stays under the joint when level ground supplies a normal", (): void => {
    // A half turn about forward puts the sole's outward +Y below the
    // joint. A level terrain hit must leave the link's rest pose intact.
    const sole: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
    const read: ReturnType<typeof prepareLeggedGround> =
      prepareLeggedGround(LEVEL, [stance(0, 30)], IDENTITY, sole);
    assert.ok(same(read(foot(0, 30, null)), yaw(30)));
  });

  test("a contact turned off the link keeps its own heading on the surface", () => {
    // The contact's forward is +X, 90 degrees from the link's +Z.
    const contact: IAutoMovieQuaternion = yaw(90);
    const read = prepareLeggedGround(LEVEL, [stance(0, 30)], IDENTITY, contact);
    const link: IAutoMovieQuaternion = read(foot(0, 30, null));
    assert.ok(same(link, yaw(30)));
    assert.ok(same(AutoMovieEngineQuaternion.multiply(link, contact), yaw(120)));
  });

  test("a tilted normal stands the contact's +Y along it and keeps the heading", () => {
    const tilt: number = Math.PI / 9;
    const normal: IAutoMovieVector3 = { x: 0, y: 2 * Math.cos(tilt), z: 2 * Math.sin(tilt) };
    const read = prepareLeggedGround(LEVEL, [stance(0, 0, normal)], IDENTITY, IDENTITY);
    const rotation: IAutoMovieQuaternion = read(foot(0, 0, null));
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(rotation, UP);
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(up.x) < 1e-12);
    assert.ok(Math.abs(up.y - Math.cos(tilt)) < 1e-12);
    assert.ok(Math.abs(up.z - Math.sin(tilt)) < 1e-12);
    assert.ok(Math.abs(forward.x) < 1e-12 && forward.z > 0);
  });

  test("a stance's own normal wins over the ground's, and a null one stays flat", () => {
    const steep: IAutoMovieMotionGround = {
      height: (): number => 0,
      normal: (): IAutoMovieVector3 => ({ x: 1, y: 1, z: 0 }),
    };
    const read = prepareLeggedGround(steep, [stance(0, 40, UP), stance(1, 60, null)], IDENTITY, IDENTITY);
    assert.ok(same(read(foot(0, 40, null)), yaw(40)));
    assert.ok(same(read(foot(1, 15, null)), yaw(15)));
  });

  test("a swing turns between its two plants on the minimum-jerk share", () => {
    const read = prepareLeggedGround(LEVEL, [stance(0, 0), stance(1, 90)], IDENTITY, IDENTITY);
    assert.ok(same(read(foot(0, 0, 0)), yaw(0)));
    // The minimum-jerk share u³(10 - 15u + 6u²) is 1/2 at u = 1/2 and
    // 0.05792 at u = 1/5; a slerp about one axis turns linearly in it.
    assert.ok(same(read(foot(0, 0, 0.5)), yaw(45)));
    assert.ok(same(read(foot(0, 0, 0.2)), yaw(90 * 0.05792)));
    assert.ok(same(read(foot(0, 0, 1)), yaw(90)));
  });

  test("the last plant's swing has no next plant and stays flat", () => {
    const read = prepareLeggedGround(LEVEL, [stance(0, 0), stance(1, 90)], IDENTITY, IDENTITY);
    assert.ok(same(read(foot(1, 25, 0.5)), yaw(25)));
  });
});

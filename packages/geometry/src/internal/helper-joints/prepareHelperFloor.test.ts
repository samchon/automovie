import type {
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperFloor,
  IAutoMovieHelperPose,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { identity, inverse, multiply, rotateVector } from "../rotation/quaternion";
import { prepareHelperFloor } from "./prepareHelperFloor";
import { prepareHelperLocals } from "./prepareHelperLocals";

/** Rounding of a few products and sums of numbers below ten. */
const ROUNDING: number = 1e-13;

const CHAIN: readonly AutoMovieSkinHelperBone[] = ["tongueRoot", "tongueBody", "tongueTip"];

/**
 * Three joints one apart along +X, one over the plane y = 0. Flexion lifts +X,
 * abduction turns about +Y and twist about +X.
 */
function chainOf(
  order: Pick<IAutoMovieJointAxes, "twistPlacement" | "rotationOrder"> = {},
): IAutoMovieHelperBone[] {
  const free = { min: -180, max: 180 };
  return CHAIN.map((bone, i): IAutoMovieHelperBone => ({
    bone,
    parent: i === 0 ? "jaw" : CHAIN[i - 1]!,
    rest: { ...Transform.identity(), translation: i === 0 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 } },
    constraint: { flexion: free, abduction: free, twist: free },
    axes: {
      flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 1, y: 0, z: 0 },
      ...order,
    },
  }));
}

/** The plane under a bar whose lower edges lie half a unit over it. */
const FLOOR: IAutoMovieHelperFloor = {
  normal: { x: 0, y: 2, z: 0 },
  offset: 0,
  chain: CHAIN.map((bone) => ({ bone, clearance: 0.5 })),
  end: { position: { x: 3, y: 1, z: 0 }, clearance: 0.5 },
  points: [-0.4, 0.4].flatMap((z) => [
    { position: { x: 0, y: 0.5, z }, joints: ["jaw", "tongueRoot"], weights: [0.5, 0.5] },
    { position: { x: 1, y: 0.5, z }, joints: ["tongueRoot", "tongueBody"], weights: [0.5, 0.5] },
    { position: { x: 2, y: 0.5, z }, joints: ["jaw", "tongueBody", "tongueTip"], weights: [0.2, 0.3, 0.5] },
    { position: { x: 3, y: 0.5, z }, joints: ["tongueTip"], weights: [1] },
  ] satisfies IAutoMovieHelperFloor.IPoint[]),
};

interface IFrame { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion }

/** Joint frames of a pose in the frame of the joint that carries the plane. */
function framesOf(
  helpers: readonly IAutoMovieHelperBone[], poses: IAutoMovieHelperPose[],
): Map<AutoMovieSkinJoint, IFrame> {
  const locals = prepareHelperLocals(helpers)({ helpers: poses });
  const frames: Map<AutoMovieSkinJoint, IFrame> = new Map([
    ["jaw", { position: { x: 0, y: 0, z: 0 }, rotation: identity() }],
  ]);
  helpers.forEach((helper, i): void => {
    const { position, rotation }: IFrame = frames.get(helper.parent)!;
    const arm: IAutoMovieVector3 = rotateVector(rotation, locals[i]!.translation);
    frames.set(helper.bone, {
      position: { x: position.x + arm.x, y: position.y + arm.y, z: position.z + arm.z },
      rotation: multiply(rotation, locals[i]!.rotation),
    });
  });
  return frames;
}

/** Heights of a floor's points over the plane, skinned linearly. */
function heightsOf(
  helpers: readonly IAutoMovieHelperBone[], poses: IAutoMovieHelperPose[], floor: IAutoMovieHelperFloor = FLOOR,
): number[] {
  const rest = framesOf(helpers, []);
  const posed = framesOf(helpers, poses);
  return floor.points.map(({ position, joints, weights }): number =>
    joints.reduce((sum, joint, k): number => {
      const from: IFrame = rest.get(joint)!;
      const to: IFrame = posed.get(joint)!;
      const arm: IAutoMovieVector3 = rotateVector(multiply(to.rotation, inverse(from.rotation)), {
        x: position.x - from.position.x, y: position.y - from.position.y, z: position.z - from.position.z,
      });
      return sum + weights[k]! * (to.position.y + arm.y);
    }, -floor.offset));
}

function turned(
  bone: AutoMovieSkinHelperBone, flexion: number, abduction: number = 0, twist: number = 0,
): IAutoMovieHelperPose {
  return { bone, flexion, abduction, twist };
}

describe("prepareHelperFloor", (): void => {
  test("lays the sum of several lowering joints on the plane and no deeper", (): void => {
    const helpers = chainOf();
    const stop = prepareHelperFloor(helpers, FLOOR);
    for (const poses of [
      [turned("tongueRoot", -40)],
      [turned("tongueRoot", -40), turned("tongueBody", -40)],
      [turned("tongueRoot", -40), turned("tongueBody", -40), turned("tongueTip", -80)],
      [{ ...turned("tongueRoot", -20), translation: { x: 0.3, y: -2, z: 0 } }, turned("tongueTip", -60)],
    ]) {
      assert.ok(Math.min(...heightsOf(helpers, poses)) < -0.1, "the pose passes the plane unstopped");
      const least: number = Math.min(...heightsOf(helpers, stop(poses)));
      assert.ok(Math.abs(least) <= ROUNDING, `lowest point at ${least}`);
    }
  });

  test("stops a flexion where the next joint comes to its clearance", (): void => {
    // The next joint is one away and may sink by a half, so the angle is 30 degrees.
    const [root] = prepareHelperFloor(chainOf(), { ...FLOOR, points: [] })([turned("tongueRoot", -70)]);
    assert.ok(Math.abs(root!.flexion! + 30) <= 1e-12);
  });

  test("raises a point that still lies too low by its deficit over the helpers' share", (): void => {
    const helpers = chainOf();
    const point: IAutoMovieHelperFloor.IPoint = {
      position: { x: 0, y: 0.5, z: 0 }, joints: ["jaw", "tongueRoot"], weights: [0.75, 0.25],
    };
    const floor: IAutoMovieHelperFloor = {
      ...FLOOR, chain: [{ bone: "tongueRoot", clearance: 0 }], end: { ...FLOOR.end, clearance: 0 }, points: [point],
    };
    // The root sinks to the plane, so the point sinks by a quarter and stays over it.
    const slide = (y: number): IAutoMovieHelperPose => ({
      bone: "tongueRoot", flexion: null, abduction: null, twist: null, translation: { x: 0, y, z: 0 },
    });
    const stop = prepareHelperFloor(helpers, floor);
    assert.ok(Math.abs(stop([slide(-3)])[0]!.translation!.y + 1) <= ROUNDING);
    // With three quarters on the root it would sink to -0.25, so the root rises by a third.
    const heavy = prepareHelperFloor(helpers, { ...floor, points: [{ ...point, weights: [0.25, 0.75] }] });
    assert.ok(Math.abs(heavy([slide(-3)])[0]!.translation!.y + 2 / 3) <= ROUNDING);
  });

  test("keeps the plane under every order of composition, with turns about the other axes", (): void => {
    for (const order of [
      { twistPlacement: "proximal" }, { twistPlacement: "distal" }, { rotationOrder: "flexion-abduction-twist" },
    ] as const) {
      const helpers = chainOf(order);
      const stop = prepareHelperFloor(helpers, FLOOR);
      const poses = [
        turned("tongueRoot", -50, 25, 35), turned("tongueBody", -40, -15, 20), turned("tongueTip", -60, 30, -50),
      ];
      const least: number = Math.min(...heightsOf(helpers, stop(poses)));
      assert.ok(least >= -ROUNDING, `${Object.values(order)[0]}: lowest point at ${least}`);
    }
  });

  test("returns a pose that stays over the plane itself and leaves its input alone", (): void => {
    const helpers = chainOf();
    const stop = prepareHelperFloor(helpers, FLOOR);
    for (const poses of [[], [turned("tongueRoot", 0)], [turned("tongueRoot", 30), turned("tongueTip", 20)]])
      assert.equal(stop(poses), poses);
    const low = [turned("tongueRoot", -60), turned("tongueBody", -30)];
    const copy = structuredClone(low);
    const first = stop(low);
    assert.deepEqual(low, copy);
    stop([turned("tongueTip", -90)]);
    assert.deepEqual(stop(low), first, "a read does not depend on the one before");
  });

  test("holds a joint and a point that rest under their clearance at their rest height", (): void => {
    const helpers = chainOf();
    const stop = prepareHelperFloor(helpers, {
      ...FLOOR, offset: 0.75, chain: CHAIN.map((bone) => ({ bone, clearance: 2 })), end: { ...FLOOR.end, clearance: 2 },
    });
    const rest = CHAIN.map((bone) => turned(bone, 0));
    assert.equal(stop(rest), rest);
  });

  test("moves the stopped points continuously with the pose", (): void => {
    const helpers = chainOf();
    const stop = prepareHelperFloor(helpers, FLOOR);
    const read = (t: number): number[] => heightsOf(helpers, stop([
      turned("tongueRoot", -60 * t, 20 * t, 40 * t), turned("tongueBody", -50 * t), turned("tongueTip", -70 * t),
    ]));
    // A step ten times finer must shrink the greatest change with it.
    const change = (steps: number): number => {
      let most: number = 0;
      let last: number[] = read(0);
      for (let i = 1; i <= steps; ++i) {
        const next: number[] = read(i / steps);
        next.forEach((height, k): void => { most = Math.max(most, Math.abs(height - last[k]!)); });
        last = next;
      }
      return most;
    };
    assert.ok(change(20_000) < change(2_000) / 3);
  });
});

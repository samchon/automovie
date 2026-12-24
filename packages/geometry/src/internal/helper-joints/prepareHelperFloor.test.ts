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

  /** One point that the first helper alone carries, one over the plane y = 0. */
  const LONE: IAutoMovieHelperFloor = {
    ...FLOOR,
    chain: [{ bone: "tongueRoot", clearance: 0 }],
    end: { ...FLOOR.end, clearance: 0 },
    points: [{ position: { x: 0, y: 1, z: 0 }, joints: ["tongueRoot"], weights: [1] }],
  };
  const slid = (x: number, y: number, z: number): IAutoMovieHelperPose => ({
    bone: "tongueRoot", flexion: null, abduction: null, twist: null, translation: { x, y, z },
  });
  const upright = (joint: IAutoMovieHelperPose | undefined): number => 1 + joint!.translation!.y;

  test("lifts a point onto the relief at its place along the plane", (): void => {
    // Along +X the rows follow each other toward -Z. The height is 2 + u + 3 v.
    const height = (u: number, v: number): number => 2 + u + 3 * v;
    const relief: IAutoMovieHelperFloor.IRelief = {
      corner: { x: 1, y: 7, z: 2 }, along: { x: 5, y: 1, z: 0 }, step: 0.5, columns: 3,
      heights: [0, 1].flatMap((v) => [0, 1, 2].map((u) => height(u, v))),
    };
    const stop = prepareHelperFloor(chainOf(), { ...LONE, relief });
    for (const [x, z, u, v] of [
      [1, 2, 0, 0], [1.6, 1.9, 1.2, 0.2], [2, 1.5, 2, 1],
      // Beyond the grid the nearest edge holds.
      [9, 1.75, 2, 0.5], [-3, 9, 0, 0], [1.5, -8, 1, 1],
    ] as const)
      // The point rests one over the plane and beyond the corner (0, 1), five high.
      // It keeps that depth of four, and its joint never passes the plane.
      assert.ok(Math.abs(upright(stop([slid(x, -4, z)])[0]) - Math.max(0, height(u, v) - 4)) <= ROUNDING);
    const open = prepareHelperFloor(chainOf(), {
      ...LONE, relief: { ...relief, heights: relief.heights.map((h, i) => (i === 3 ? 0 : h)) },
    });
    // The corner nearest the rest point is open, so no rest depth is granted.
    assert.ok(Math.abs(upright(open([slid(2, -4, 1.5)])[0]) - height(2, 1)) <= ROUNDING);
    assert.ok(Math.abs(upright(open([slid(1.75, -4, 1.75)])[0]) - height(1.5, 0.5)) <= ROUNDING);
  });

  test("halts under a ceiling at the last share of the way that stays clear", (): void => {
    const stop = prepareHelperFloor(chainOf(), {
      ...LONE, ceiling: { normal: { x: 0, y: -3, z: 0 }, offset: -1.75 },
    });
    // The ceiling hangs at 1.75, so a rise of 3 stops after a quarter of the way.
    const [root] = stop([slid(2, 3, -1)]);
    for (const [read, whole] of [[root!.translation!.x, 2], [root!.translation!.y, 3], [root!.translation!.z, -1]] as const)
      assert.ok(Math.abs(read / whole - 0.25) <= 2 ** -12, `${read} of ${whole}`);
    assert.ok(upright(root) <= 1.75);
    const carried = (weight: number) => prepareHelperFloor(chainOf(), {
      ...LONE, ceiling: { normal: { x: 0, y: -3, z: 0 }, offset: -1.75 },
      points: [{ ...LONE.points[0]!, joints: ["jaw", "tongueRoot"], weights: [1 - weight, weight] }],
    });
    // Half carried, the point halts at half the rise. Carried by less, it goes with the joint.
    assert.ok(Math.abs(carried(0.5)([slid(0, 3, 0)])[0]!.translation!.y - 1.5) <= 3 * 2 ** -12);
    const loose = [slid(0, 3, 0)];
    assert.equal(carried(0.49)(loose), loose);
    const clear = [slid(2, 0.7, 0)];
    assert.equal(stop(clear), clear);
  });

  test("lies on the relief and under the ceiling on the whole way", (): void => {
    // A wall two high stands from x = 1 on, and the ceiling hangs at 2.5 from x = 2 on
    // and at 1.5 from x = 3 on: a point passes the wall and halts before the last.
    const ramp = (heights: number[]): IAutoMovieHelperFloor.IRelief => ({
      corner: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 }, step: 1, columns: 5, heights: [...heights, ...heights],
    });
    const stop = prepareHelperFloor(chainOf(), {
      ...LONE, relief: ramp([0, 2, 2, 2, 2]),
      ceiling: { normal: { x: 0, y: -1, z: 0 }, offset: -4, relief: ramp([0, 0, 1.5, 2.5, 2.5]) },
    });
    const [root] = stop([slid(4, 0, 0)]);
    // Between x = 2 and 3 the ceiling falls from 2.5 to 1.5 and meets the wall at 2.5.
    assert.ok(Math.abs(root!.translation!.x - 2.5) <= 4 * 2 ** -12);
    assert.ok(Math.abs(upright(root) - 2) <= ROUNDING);
  });

  test("turns the ceiling with the joint's opening and grants what the joint alone does", (): void => {
    const floor: IAutoMovieHelperFloor = {
      ...LONE, points: [{ position: { x: 1, y: 1, z: 0 }, joints: ["tongueRoot"], weights: [1] }],
      ceiling: { normal: { x: 0, y: -1, z: 0 }, offset: -1.2 },
    };
    const about = (degrees: number): IAutoMovieQuaternion => {
      const half: number = degrees * Math.PI / 360;
      return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
    };
    const rise = (degrees: number, lift: number = 0): number => {
      const [root] = prepareHelperFloor(chainOf(), floor, () => ({
        rotation: about(degrees), translation: { x: 0, y: lift, z: 0 },
      }))([slid(0, 3, 0)]);
      return root!.translation!.y;
    };
    // Turned by a, the point (1, 1 + r) stands at sin a + (1 + r) cos a.
    for (const a of [0, -10, -30]) {
      const angle: number = a * Math.PI / 180;
      assert.ok(Math.abs(rise(a) - ((1.2 - Math.sin(angle)) / Math.cos(angle) - 1)) <= 3 * 2 ** -12, `${a} degrees`);
    }
    // A joint that slid up by 0.1 leaves 0.1 less, one that slid down 0.5 more.
    assert.ok(Math.abs(rise(0, 0.1) - 0.1) <= 3 * 2 ** -12);
    assert.ok(Math.abs(rise(0, -0.5) - 0.7) <= 3 * 2 ** -12);
    // At 45 degrees the joint alone puts the point over the ceiling, so no rise is left.
    assert.equal(rise(45), 0);
  });
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFloorReadingReading } from "../floor-support/IHumanFloorReadingReading";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { motionHumanBody } from "../test/human/motionHumanBody";
import { prepareHumanFloorReading } from "./prepareHumanFloorReading";

const ID: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("a targeted toe pad shares the floor with all rigid toe witnesses", (): void => {
  const body: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const contact: RegExp[] = [/^leftToes$/];
  const pose: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(ZERO, 0);
  const bare: IHumanFloorReadingReading = prepareHumanFloorReading(body, contact, []).read(pose);
  const padded: IHumanFloorReadingReading = prepareHumanFloorReading(body, contact, [
    { bone: "leftToes", point: { ...body.surfaces.sockets.toeLeft.point } },
  ]).read(pose);
  assert.ok(padded.points[0]!.y < bare.parts[0]!);
  assert.equal(padded.parts[0], padded.points[0]!.y);
  assert.deepEqual(padded.heights.slice(0, -1), bare.heights);
  assert.equal(padded.owners[padded.of.at(-1)!], "leftToes");
});

function syntheticBody(): IAutoMovieMotionHumanBody {
  const boneList: IAutoMovieBone[] = [
    {
      bone: "hips",
      parent: null,
      rest: { translation: ZERO, rotation: ID, scale: { x: 1, y: 1, z: 1 } },
      constraint: null,
    },
    {
      bone: "leftFoot",
      parent: "hips",
      rest: {
        translation: { x: -0.1, y: -0.8, z: 0 },
        rotation: ID,
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
    {
      bone: "rightFoot",
      parent: "hips",
      rest: {
        translation: { x: 0.1, y: -0.8, z: 0 },
        rotation: ID,
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
  ];
  const skeleton: IAutoMovieSkeleton = {
    id: "floor-reading-fixture",
    bones: boneList,
  };
  const bones: (IAutoMovieBone | undefined)[] = [];
  for (const b of boneList) bones[AutoMovieEngineBoneIndex[b.bone]] = b;

  const hullPoints: IAutoMovieVector3[] = [-0.05, 0.05].flatMap((x) =>
    [-0.04, 0.04].flatMap((y) => [-0.1, 0.1].map((z) => ({ x, y, z }))),
  );
  const segments: IAutoMovieMotionHumanColliders.ISegment[] = [
    {
      bone: "hips",
      offset: { x: 0, y: 0.05, z: 0 },
      rotation: ID,
      shapes: [
        // Exercises the `sphere === true` fresh-centre path.
        {
          id: "hip-sphere",
          kind: "sphere",
          material: "skin",
          radius: 0.1,
          transform: { position: { x: 0, y: 0.02, z: 0 }, rotation: ID },
        },
        // Exercises the non-sphere `candidates !== undefined` + `scratchCentre` path.
        {
          id: "hip-box",
          kind: "box",
          material: "skin",
          halfExtents: { x: 0.12, y: 0.06, z: 0.08 },
          transform: { position: { x: 0.01, y: -0.02, z: 0 }, rotation: ID },
        },
      ],
    },
    {
      bone: "leftFoot",
      offset: ZERO,
      rotation: ID,
      shapes: [
        // Exercises the `hull` `collectHullPoint` + `try/finally` path.
        {
          id: "left-foot-hull",
          kind: "hull",
          material: "rigid",
          points: hullPoints,
          transform: { position: { x: 0, y: -0.02, z: 0.03 }, rotation: ID },
        },
      ],
    },
    {
      bone: "rightFoot",
      offset: ZERO,
      rotation: ID,
      shapes: [
        // Exercises the `capsule` `candidates !== undefined` path.
        {
          id: "right-foot-capsule",
          kind: "capsule",
          material: "rigid",
          radius: 0.04,
          halfLength: 0.06,
          transform: { position: { x: 0, y: -0.01, z: 0 }, rotation: ID },
        },
      ],
    },
  ];

  const poseResolution =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    );
  const projection = {
    joints: (j: IAutoMovieJointPose): IAutoMovieJointPose => j,
    values: (
      bone: IAutoMovieJointPose["bone"],
      flexion: number,
      abduction: number,
      twist: number,
    ): IAutoMovieJointPose => ({ bone, flexion, abduction, twist }),
  };

  const dummyRegion = { bone: "hips", point: ZERO, normal: { x: 0, y: 1, z: 0 } };
  const surfaces = {
    regions: new Proxy<Record<string, typeof dummyRegion>>(
      {},
      { get: () => dummyRegion },
    ),
  };

  return {
    skeleton,
    bones,
    poseResolution,
    projection,
    surfaces,
    colliders: { segments },
  } as unknown as IAutoMovieMotionHumanBody;
}

function postureAt(y: number, yaw: number, pitch: number): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0.25, y, z: -0.5 },
    yaw,
    pitch,
    roll: 0,
    joints: {},
    limbs: {},
  };
}

describe("prepareHumanFloorReading", () => {
  test("computes exact closed-form lows across sphere, box, hull and capsule, isolates scratch vectors and returns independent snapshots", () => {
    const body = syntheticBody();
    const reader = prepareHumanFloorReading(
      body,
      [/^leftFoot$/, /^rightFoot$/],
      [
        { bone: "hips" },
        { bone: "leftFoot", point: { x: 0, y: -0.02, z: 0.05 } },
      ],
    );

    assert.deepEqual(reader.members, [[2], [3]]);

    const postureA = postureAt(0.9, 0, 0);
    const postureB = postureAt(1.65, 90, 15);

    const readA1 = reader.read(postureA);
    // Exact closed-form lows at postureA (hips at y=0.9, identity rotation):
    // 0: hip-sphere: 0.9 + 0.05 + 0.02 - 0.1 = 0.87
    // 1: hip-box:    0.9 + 0.05 - 0.02 - 0.06 = 0.87
    // 2: leftFoot hull: 0.9 - 0.8 - 0.02 - 0.04 = 0.04
    // 3: rightFoot capsule (Y-axis): 0.9 - 0.8 - 0.01 - 0.06 - 0.04 = -0.01
    assert.ok(Math.abs(readA1.lows[0]! - 0.87) < 1e-12);
    assert.ok(Math.abs(readA1.lows[1]! - 0.87) < 1e-12);
    assert.ok(Math.abs(readA1.lows[2]! - 0.04) < 1e-12);
    assert.ok(Math.abs(readA1.lows[3]! - -0.01) < 1e-12);
    assert.ok(Math.abs(readA1.parts[0]! - 0.04) < 1e-12);
    assert.ok(Math.abs(readA1.parts[1]! - -0.01) < 1e-12);
    // Target 1: leftFoot origin (0.15, 0.1, -0.5) + offset (0, -0.02, 0.05) = (0.15, 0.08, -0.45).
    assert.ok(Math.abs(readA1.points[1]!.x - 0.15) < 1e-12);
    assert.ok(Math.abs(readA1.points[1]!.y - 0.08) < 1e-12);
    assert.ok(Math.abs(readA1.points[1]!.z - -0.45) < 1e-12);

    // Every returned spot must be a distinct object (scratchCentre must never alias!).
    const spotRefs = new Set<IAutoMovieVector3>(readA1.spots);
    assert.equal(spotRefs.size, readA1.spots.length);
    assert.equal(readA1.heights.length, readA1.spots.length);
    assert.equal(readA1.of.length, readA1.spots.length);

    // Snapshot readA1 values before calling read(postureB).
    const a1SpotsBefore = readA1.spots.map((s) => [s.x, s.y, s.z] as const);
    const a1PointsBefore = readA1.points.map((p) => [p.x, p.y, p.z] as const);
    const a1LowsBefore = readA1.lows.slice();
    const a1PartsBefore = readA1.parts.slice();
    const a1HeightsBefore = readA1.heights.slice();

    const readB = reader.read(postureB);
    assert.ok(readB.parts[0]! > readA1.parts[0]! + 0.5);

    // readA1's spots, points, lows, parts and heights remain completely untouched.
    for (let i: number = 0; i < readA1.spots.length; ++i) {
      assert.ok(Object.is(readA1.spots[i]!.x, a1SpotsBefore[i]![0]));
      assert.ok(Object.is(readA1.spots[i]!.y, a1SpotsBefore[i]![1]));
      assert.ok(Object.is(readA1.spots[i]!.z, a1SpotsBefore[i]![2]));
    }
    for (let i: number = 0; i < readA1.points.length; ++i) {
      assert.ok(Object.is(readA1.points[i]!.x, a1PointsBefore[i]![0]));
      assert.ok(Object.is(readA1.points[i]!.y, a1PointsBefore[i]![1]));
      assert.ok(Object.is(readA1.points[i]!.z, a1PointsBefore[i]![2]));
    }
    assert.deepEqual(readA1.lows, a1LowsBefore);
    assert.deepEqual(readA1.parts, a1PartsBefore);
    assert.deepEqual(readA1.heights, a1HeightsBefore);

    // Re-reading postureA yields bit-exact Object.is results with fresh object references.
    const readA2 = reader.read(postureA);
    assert.equal(readA2.spots.length, readA1.spots.length);
    assert.deepEqual(readA2.of, readA1.of);
    assert.deepEqual(readA2.owners, readA1.owners);
    assert.notEqual(readA2.owners, readA1.owners);
    for (let i: number = 0; i < readA1.lows.length; ++i)
      assert.ok(Object.is(readA2.lows[i], readA1.lows[i]), `lows[${i}]`);
    for (let i: number = 0; i < readA1.parts.length; ++i)
      assert.ok(Object.is(readA2.parts[i], readA1.parts[i]), `parts[${i}]`);
    for (let i: number = 0; i < readA1.heights.length; ++i)
      assert.ok(Object.is(readA2.heights[i], readA1.heights[i]), `heights[${i}]`);
    for (let i: number = 0; i < readA1.spots.length; ++i) {
      assert.notEqual(readA2.spots[i], readA1.spots[i]);
      assert.ok(Object.is(readA2.spots[i]!.x, readA1.spots[i]!.x));
      assert.ok(Object.is(readA2.spots[i]!.y, readA1.spots[i]!.y));
      assert.ok(Object.is(readA2.spots[i]!.z, readA1.spots[i]!.z));
    }
  });
});

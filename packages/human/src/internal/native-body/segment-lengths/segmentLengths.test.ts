import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1SegmentLengths,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import type { IHumanSegmentLengthSpec } from "./IHumanSegmentLengthSpec";
import { readHumanExtremityAxes } from "./readHumanExtremityAxes";
import { readHumanSegmentLengths } from "./readHumanSegmentLengths";
import { scaleHumanSegmentLengthChain } from "./scaleHumanSegmentLengthChain";
import { scaleHumanSegmentLengthLocal } from "./scaleHumanSegmentLengthLocal";
import { solveHumanElbowOffsetOnRun } from "./solveHumanElbowOffsetOnRun";
import { standHumanSkeletonChain } from "./standHumanSkeletonChain";
import { stretchHumanFootDirection } from "./stretchHumanFootDirection";

function vclose(
  a: readonly number[],
  b: readonly number[],
  eps: number = 1e-6,
): boolean {
  return (
    a.length === b.length &&
    a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= eps)
  );
}

const SYNTHETIC_SPEC: IHumanSegmentLengthSpec = {
  chain: [
    { name: "pelvis", parent: null, offset: [0, 900, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "thorax", parent: "pelvis", offset: [0, 500, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "head", parent: "thorax", offset: [0, 150, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "humerus", parent: "thorax", offset: [0, -50, 150], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "forearm", parent: "humerus", offset: [0, -280, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "hand", parent: "forearm", offset: [0, -240, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "index.proximal", parent: "hand", offset: [0, -80, 20], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "index.middle", parent: "index.proximal", offset: [0, -40, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "index.distal", parent: "index.middle", offset: [0, -25, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "middle.proximal", parent: "hand", offset: [0, -80, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "middle.middle", parent: "middle.proximal", offset: [0, -45, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "middle.distal", parent: "middle.middle", offset: [0, -28, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "pinky.proximal", parent: "hand", offset: [0, -75, -20], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "pinky.middle", parent: "pinky.proximal", offset: [0, -30, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "pinky.distal", parent: "pinky.middle", offset: [0, -18, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "femur", parent: "pelvis", offset: [0, 0, 95], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "tibia", parent: "femur", offset: [0, -420, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "foot", parent: "tibia", offset: [0, -400, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "bigtoe.proximal", parent: "foot", offset: [140, -50, -20], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "bigtoe.distal", parent: "bigtoe.proximal", offset: [30, 0, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "littletoe.proximal", parent: "foot", offset: [120, -50, 40], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
    { name: "littletoe.distal", parent: "littletoe.proximal", offset: [18, 0, 0], rotation: HUMAN_SEGMENT_FRAME_IDENTITY },
  ],
  points: {
    axisCrown: { frame: "head", local: [0, 140, 0] },
    footEnd: { frame: "foot", local: [170, -50, 0] },
    indexEnd: { frame: "index.distal", local: [0, -20, 0] },
    middleEnd: { frame: "middle.distal", local: [0, -22, 0] },
    pinkyEnd: { frame: "pinky.distal", local: [0, -16, 0] },
    bigtoeEnd: { frame: "bigtoe.distal", local: [25, 0, 0] },
    littletoeEnd: { frame: "littletoe.distal", local: [15, 0, 0] },
  },
  directions: {
    "leg.fan.up": { frame: "foot", local: [0, 1, 0] },
  },
  fingers: ["index", "middle", "pinky"],
  toes: ["bigtoe", "littletoe"],
  elbowTurnLocal: [0, 0, 20],
  referenceAnkleHeightMm: 80,
};

describe("segment-lengths", () => {
  test("reads orthonormal extremity axes and exact identity round trip on synthetic chain", () => {
    const axes = readHumanExtremityAxes(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
    );
    assert.ok(vclose(axes.hand[0], [0, -1, 0], 1e-12));
    assert.ok(vclose(axes.hand[1], [0, 0, 1], 1e-12));
    assert.ok(vclose(axes.foot[0], [1, 0, 0], 1e-12));
    assert.ok(vclose(axes.foot[1], [0, 0, -1], 1e-12));

    const ref: IAutoMovieHumanF1SegmentLengths.IFields = readHumanSegmentLengths(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
      SYNTHETIC_SPEC.fingers,
    );
    assert.ok(nclose(ref.upperArm, 280, 1e-12));
    assert.ok(nclose(ref.thigh, 420, 1e-12));
    assert.ok(nclose(ref.shank, 400, 1e-12));
    assert.ok(nclose(ref.handBreadth, 40, 1e-12));
    assert.ok(nclose(ref.footBreadth, 60, 1e-12));

    // Identity round trip preserves the chain reference itself.
    const unchanged: readonly IAutoMovieHumanSegmentJoint[] =
      scaleHumanSegmentLengthChain(ref, ref, SYNTHETIC_SPEC);
    assert.strictEqual(unchanged, SYNTHETIC_SPEC.chain);
  });

  test("solveHumanElbowOffsetOnRun preserves turn heading and exact glenohumeral distance", () => {
    const turn: AutoMovieVector3Tuple = [0, 0, 20];
    const refOffset: AutoMovieVector3Tuple = [0, -280, 0];
    const targetL: number = 310;
    const solved: AutoMovieVector3Tuple = solveHumanElbowOffsetOnRun(
      refOffset,
      turn,
      targetL,
    );
    assert.ok(nclose(Math.hypot(solved[0], solved[1], solved[2]), targetL, 1e-12));
    // Collinearity: (solved - turn) x (refOffset - turn) == 0.
    const a: AutoMovieVector3Tuple = [
      solved[0] - turn[0],
      solved[1] - turn[1],
      solved[2] - turn[2],
    ];
    const b: AutoMovieVector3Tuple = [
      refOffset[0] - turn[0],
      refOffset[1] - turn[1],
      refOffset[2] - turn[2],
    ];
    const cross: AutoMovieVector3Tuple = [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    assert.ok(vclose(cross, [0, 0, 0], 1e-9));

    // Unreachable length shorter than perpendicular distance from origin to run line throws.
    assert.ok(
      throwsError(
        () => solveHumanElbowOffsetOnRun([0, -280, 0], [0, 0, 20], 10),
        "cannot reach",
      ),
    );
    assert.ok(
      throwsError(
        () => solveHumanElbowOffsetOnRun([0, -280, 0], [0, 0, 20], 0),
        "must be positive",
      ),
    );
  });

  test("standing chain keeps ankle height fixed when thigh and shank scale, and foot stretch is monotone", () => {
    const ref: IAutoMovieHumanF1SegmentLengths.IFields = readHumanSegmentLengths(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
      SYNTHETIC_SPEC.fingers,
    );
    const taller: IAutoMovieHumanF1SegmentLengths.IFields = {
      ...ref,
      thigh: ref.thigh * 1.15,
      shank: ref.shank * 1.1,
    };
    const scaled: readonly IAutoMovieHumanSegmentJoint[] =
      scaleHumanSegmentLengthChain(taller, ref, SYNTHETIC_SPEC);
    const frames: Map<string, IAutoMovieHumanSegmentFrame> =
      humanSegmentFrameWorld(scaled, (): undefined => undefined);
    // Ankle height stays exactly at referenceAnkleHeightMm (80 mm); pelvis rises by 420*0.15 + 400*0.10 = 103 mm.
    assert.ok(
      nclose(frames.get("foot")!.origin[1], SYNTHETIC_SPEC.referenceAnkleHeightMm, 1e-12),
    );
    assert.ok(nclose(frames.get("pelvis")!.origin[1], 1003, 1e-12));

    // Direct standHumanSkeletonChain invariance.
    const stood = standHumanSkeletonChain(scaled, 95);
    const stoodFrames = humanSegmentFrameWorld(stood, (): undefined => undefined);
    assert.ok(nclose(stoodFrames.get("foot")!.origin[1], 95, 1e-12));

    // Foot direction stretch: exact 1 at identity, k_L along foot axis, k_B across, 1 along normal.
    const axes = readHumanExtremityAxes(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
    ).foot;
    assert.strictEqual(stretchHumanFootDirection(ref, ref, axes, [1, 0, 0]), 1);
    const wideFoot = { footLength: ref.footLength * 1.2, footBreadth: ref.footBreadth * 0.85 };
    assert.ok(nclose(stretchHumanFootDirection(wideFoot, ref, axes, [1, 0, 0]), 1.2, 1e-12));
    assert.ok(nclose(stretchHumanFootDirection(wideFoot, ref, axes, [0, 0, -1]), 0.85, 1e-12));
    assert.ok(nclose(stretchHumanFootDirection(wideFoot, ref, axes, [0, 1, 0]), 1, 1e-12));

    // Local datum scaling: axisCrown scales by headHeight; toeEnd scales by footLength.
    const scaledCrown: AutoMovieVector3Tuple = scaleHumanSegmentLengthLocal(
      { ...ref, headHeight: ref.headHeight * 1.1 },
      ref,
      "axisCrown",
      SYNTHETIC_SPEC,
    );
    assert.ok(vclose(scaledCrown, [0, 154, 0], 1e-12));
    const scaledToeEnd: AutoMovieVector3Tuple = scaleHumanSegmentLengthLocal(
      { ...ref, footLength: ref.footLength * 1.2 },
      ref,
      "bigtoeEnd",
      SYNTHETIC_SPEC,
    );
    assert.ok(vclose(scaledToeEnd, [30, 0, 0], 1e-12));
  });
});

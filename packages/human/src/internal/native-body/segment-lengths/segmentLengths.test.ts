import { nclose, throwsError } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanExtremityDimensions,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_SEGMENT_FRAME_IDENTITY } from "../../kinematics/segment-frame/HUMAN_SEGMENT_FRAME_IDENTITY";
import { humanSegmentFrameWorld } from "../../kinematics/segment-frame/humanSegmentFrameWorld";
import type { IHumanSegmentLengthSpec } from "./IHumanSegmentLengthSpec";
import { applyHumanExtremityEdit } from "./applyHumanExtremityEdit";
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
  test("floor alignment never evaluates an unrelated limb", () => {
    const chain = SYNTHETIC_SPEC.chain.map((joint) => joint.name === "forearm"
      ? { ...joint, get rotation(): never { throw new Error("Unexpected arm evaluation"); } }
      : joint);
    const result = standHumanSkeletonChain(chain, 95);
    assert.equal(result[0]!.offset[1], 915);
    assert.strictEqual(result.find((joint) => joint.name === "forearm"),
      chain.find((joint) => joint.name === "forearm"));
  });

  test("registered proportions move joint offsets and their own distal datums together", () => {
    const base: ReturnType<typeof readHumanSegmentLengths> = readHumanSegmentLengths(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
      SYNTHETIC_SPEC.fingers,
    );
    const hand: NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"] = { handLength: 200, palmLength: 100, handBreadth: 80, thumbLength: 60 };
    const foot: NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"] = { footLength: 240, footBreadth: 100, ankleHeight: 75 };
    const hands: NonNullable<IAutoMovieHumanExtremityDimensions["hands"]> = { left: hand, right: hand };
    const feet: NonNullable<IAutoMovieHumanExtremityDimensions["feet"]> = { left: foot, right: foot };
    const larger: typeof hand = { ...hand, handLength: 250, palmLength: 125, handBreadth: 96 };
    const longer: typeof foot = { ...foot, footLength: 300, footBreadth: 120 };
    const edit: typeof base = applyHumanExtremityEdit(base, { hands, feet }, {
      hands: { left: larger, right: larger },
      feet: { left: longer, right: longer },
    });

    let reads: number = 0;
    const bound: ReturnType<typeof scaleHumanSegmentLengthChain> =
      scaleHumanSegmentLengthChain({
        ...edit,
        get handLength(): number {
          ++reads;
          return edit.handLength;
        },
      }, base, SYNTHETIC_SPEC);
    const offset: (name: string) => AutoMovieVector3Tuple = (name: string): AutoMovieVector3Tuple =>
      bound.chain.find((joint: IAutoMovieHumanSegmentJoint): boolean =>
        joint.name === name,
      )!.offset;
    // The synthetic wrist-to-MCP run is 80 mm, distinct from either skin
    // measurement. 1e-12 mm covers binary rounding of one affine stretch.
    assert.ok(vclose(offset("middle.proximal"), [0, -100, 0], 1e-12));
    assert.ok(vclose(offset("index.proximal"), [0, -100, 24], 1e-12));
    assert.ok(vclose(offset("middle.middle"), [0, -56.25, 0], 1e-12));
    assert.ok(vclose(bound.local("middleEnd"), [0, -27.5, 0], 1e-12));
    assert.ok(vclose(offset("bigtoe.proximal"), [175, -50, -24], 1e-12));
    assert.ok(vclose(bound.local("footEnd"), [212.5, -50, 0], 1e-12));
    assert.ok(vclose(bound.local("bigtoeEnd"), [31.25, 0, 0], 1e-12));
    assert.ok(vclose(bound.local("axisCrown"), [0, 140, 0], 1e-12));
    assert.equal(reads, 1);
    assert.strictEqual(applyHumanExtremityEdit(base, { hands, feet }, { hands, feet }), base);
    assert.strictEqual(applyHumanExtremityEdit(base, { hands, feet }, {}), base);
    assert.equal(base.handLength, 80);
  });

  test("isolates thumb flexion segments and refuses incompatible measurement edits", () => {
    const bind: ReturnType<typeof readHumanSegmentLengths> = readHumanSegmentLengths(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
      SYNTHETIC_SPEC.fingers,
    );
    const base: typeof bind = {
      ...bind,
      phalanges: { ...bind.phalanges, thumb: [38, 24, 16] },
    };
    const hand: NonNullable<IAutoMovieHumanExtremityDimensions["hands"]>["left"] = { handLength: 180, palmLength: 100, handBreadth: 80, thumbLength: 60 };
    const foot: NonNullable<IAutoMovieHumanExtremityDimensions["feet"]>["left"] = { footLength: 240, footBreadth: 100, ankleHeight: 75 };
    const hands: NonNullable<IAutoMovieHumanExtremityDimensions["hands"]> = { left: hand, right: hand };
    const feet: NonNullable<IAutoMovieHumanExtremityDimensions["feet"]> = { left: foot, right: foot };
    const thumb: typeof hand = { ...hand, thumbLength: 75 };
    const edited: typeof base = applyHumanExtremityEdit(base, { hands }, {
      hands: { left: thumb, right: thumb },
    });
    // A crease at the MCP excludes the metacarpal. The dyadic ratio
    // yields integral millimetres, checked within one arithmetic round.
    assert.ok(vclose(edited.phalanges.thumb!, [38, 30, 20], 1e-12));
    assert.ok(vclose(base.phalanges.thumb!, [38, 24, 16], 1e-12));
    const palm: typeof hand = { ...hand, palmLength: 110 };
    const ankle: typeof foot = { ...foot, ankleHeight: 78 };
    assert.throws(() => applyHumanExtremityEdit(base, {}, { hands }), /missing reference/);
    assert.throws(() => applyHumanExtremityEdit(base, { hands }, {
      hands: { left: thumb, right: hand },
    }), /asymmetric/);
    assert.throws(() => applyHumanExtremityEdit(base, { hands }, {
      hands: { left: palm, right: palm },
    }), /palm/);
    assert.throws(() => applyHumanExtremityEdit(base, { feet }, {
      feet: { left: ankle, right: ankle },
    }), /ankle/);
    assert.throws(() => applyHumanExtremityEdit(base, { feet }, {
      feet, footAssembly: "independent",
    }), /independent/);
  });

  test("refuses unbounded segment scales including the distal fingertip", () => {
    const ref: ReturnType<typeof readHumanSegmentLengths> = readHumanSegmentLengths(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
      SYNTHETIC_SPEC.fingers,
    );
    for (const target of [Infinity, Number.MIN_VALUE]) {
      assert.throws(
        () => scaleHumanSegmentLengthChain(
          { ...ref, handBreadth: target },
          ref,
          SYNTHETIC_SPEC,
        ),
        /handBreadth/,
      );
      assert.throws(
        () => scaleHumanSegmentLengthChain(
          { ...ref, phalanges: { ...ref.phalanges, index: [40, 25, target] } },
          ref,
          SYNTHETIC_SPEC,
        ),
        /index/,
      );
    }
  });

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

    const ref: IAutoMovieHumanNativeFields.ILengths = readHumanSegmentLengths(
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
      scaleHumanSegmentLengthChain(ref, ref, SYNTHETIC_SPEC).chain;
    assert.strictEqual(unchanged, SYNTHETIC_SPEC.chain);
  });

  for (const length of [10, 20, Infinity, Number.MAX_VALUE])
    test(`rejects a reversed, collapsed or unrepresentable elbow run at ${length} mm`, () => {
      // Both intersections with a 10 mm sphere lie behind the turn at x=20.
      // At radius 20 the outer intersection is the turn itself.
      assert.throws(
        (): AutoMovieVector3Tuple =>
          solveHumanElbowOffsetOnRun([280, 0, 0], [20, 0, 0], length),
        /cannot reach|finite/,
      );
    });

  test("keeps the distal intersection and a forward tangent past the turn", () => {
    // Exact integer intersections at x = ±10 and the tangent at x = 0.
    assert.ok(vclose(solveHumanElbowOffsetOnRun([260, 0, 0], [-20, 0, 0], 10), [10, 0, 0], 0));
    assert.ok(vclose(solveHumanElbowOffsetOnRun([260, 10, 0], [-20, 10, 0], 10), [0, 10, 0], 0));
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
    const ref: IAutoMovieHumanNativeFields.ILengths = readHumanSegmentLengths(
      SYNTHETIC_SPEC.chain,
      SYNTHETIC_SPEC.points,
      SYNTHETIC_SPEC.directions,
      SYNTHETIC_SPEC.fingers,
    );
    const taller: IAutoMovieHumanNativeFields.ILengths = {
      ...ref,
      thigh: ref.thigh * 1.15,
      shank: ref.shank * 1.1,
    };
    const scaled: readonly IAutoMovieHumanSegmentJoint[] =
      scaleHumanSegmentLengthChain(taller, ref, SYNTHETIC_SPEC).chain;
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

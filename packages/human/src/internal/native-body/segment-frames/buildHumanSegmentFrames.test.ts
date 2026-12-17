import { nclose, throwsError } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareHumanAnatomicalSources } from "../../anatomical-source/prepareHumanAnatomicalSources";
import { humanSegmentFrameFromXY } from "../../kinematics/segment-frame/humanSegmentFrameFromXY";
import type { IHumanSegmentFrameParams } from "./IHumanSegmentFrameParams";
import { buildHumanSegmentFrames } from "./buildHumanSegmentFrames";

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

function syntheticInputs(): {
  joints: Parameters<typeof buildHumanSegmentFrames>[0];
  landmarks: Parameters<typeof buildHumanSegmentFrames>[1];
  params: IHumanSegmentFrameParams;
} {
  const joints: Parameters<typeof buildHumanSegmentFrames>[0] = {
    thigh: [10, 900, 95],
    calf: [15, 480, 100],
    foot: [15, 80, 100],
    upperarm: [-20, 1360, 150],
    lowerarm: [-25, 1080, 155],
    hand: [-20, 840, 160],
    index1: [-10, 760, 180],
    index2: [-10, 720, 180],
    index3: [-10, 695, 180],
    indexPad: [-10, 675, 180],
    middle1: [-15, 755, 160],
    middle2: [-15, 710, 160],
    middle3: [-15, 680, 160],
    middlePad: [-15, 660, 160],
    ring1: [-15, 760, 140],
    ring2: [-15, 720, 140],
    ring3: [-15, 695, 140],
    ringPad: [-15, 675, 140],
    pinky1: [-15, 770, 120],
    pinky2: [-15, 740, 120],
    pinky3: [-15, 720, 120],
    pinkyPad: [-15, 705, 120],
    thumb1: [5, 810, 180],
    thumb2: [20, 775, 195],
    thumb3: [30, 750, 205],
    thumbPad: [38, 730, 212],
    bigtoe1: [160, 25, 80],
    bigtoe2: [190, 25, 80],
    bigtoePad: [215, 25, 80],
    indextoe1: [158, 25, 105],
    indextoe2: [186, 25, 105],
    indextoePad: [210, 25, 105],
    middletoe1: [155, 25, 122],
    middletoe2: [180, 25, 122],
    middletoePad: [200, 25, 122],
    ringtoe1: [148, 25, 138],
    ringtoe2: [170, 25, 138],
    ringtoePad: [188, 25, 138],
    littletoe1: [138, 25, 152],
    littletoe2: [155, 25, 152],
    littletoePad: [170, 25, 152],
    plate: [
      [0, 1520, 75],
      [2, 1590, 75],
    ],
    breastRoot: [60, 1250, 70],
    breastTip: [100, 1250, 78],
  };
  const landmarks: Parameters<typeof buildHumanSegmentFrames>[1] = {
    suprasternale: [30, 1410, 0],
    tragion: [5, 1560, 75],
    subnasale: [100, 1535, 0],
    nasion: [95, 1595, 0],
    pronasale: [120, 1555, 0],
    globe: [75, 1585, 32],
    endocanthion: [82, 1582, 15],
    exocanthion: [80, 1582, 48],
    stomion: [96, 1515, 0],
    cheilion: [88, 1513, 22],
    epicondyleLateral: [-25, 1080, 190],
    epicondyleMedial: [-25, 1080, 120],
    styloidRadial: [-20, 840, 185],
    styloidUlnar: [-20, 840, 135],
    metacarpalBase: [-15, 815, 160],
    femoralEpicondyleLateral: [15, 480, 150],
    femoralEpicondyleMedial: [15, 480, 50],
    pternion: [-35, 25, 100],
  };
  const params: IHumanSegmentFrameParams = {
    auriclePlaneNormal: [0.5, -0.1, 1],
    breastOriginDepthMm: 28,
  };
  return { joints, landmarks, params };
}

function buildSyntheticEye(
  globe: AutoMovieVector3Tuple,
  _endocanthion: AutoMovieVector3Tuple,
  _exocanthion: AutoMovieVector3Tuple,
  headForward: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  return humanSegmentFrameFromXY(globe, headForward, [0, 1, 0]);
}

function buildSyntheticMouth(
  stomion: AutoMovieVector3Tuple,
  _cheilion: AutoMovieVector3Tuple,
  headForward: AutoMovieVector3Tuple,
  _headRight: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  return humanSegmentFrameFromXY(stomion, headForward, [0, 1, 0]);
}

function determinant(axes: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple]): number {
  const [x, y, z] = axes;
  return (
    x[0] * (y[1] * z[2] - y[2] * z[1]) -
    x[1] * (y[0] * z[2] - y[2] * z[0]) +
    x[2] * (y[0] * z[1] - y[1] * z[0])
  );
}

describe("buildHumanSegmentFrames", () => {
  test("composes a reflected index through its clinical hand and forearm before meshing", () => {
    const { joints, landmarks, params } = syntheticInputs();
    const segments = buildHumanSegmentFrames(
      joints, landmarks, params, buildSyntheticEye, buildSyntheticMouth,
    );
    const frames = new Map(segments.map((item) => [item.name, item.frame] as const));
    const branch = ["forearm", "hand", "index.proximal"];
    const symmetry = new Map(branch.map((name) => [name, "right"] as const));
    const bones = ["leftLowerArm", "leftHand", "leftIndexProximal"] as const;
    const admitted = prepareHumanAnatomicalSources(branch.map((segment, i) => ({
      label: "joint",
      parent: i === 0 ? null : i - 1,
      slot: 0,
      segment,
      side: "left",
      mirror: true,
      joint: bones[i]!,
      domain: { type: "landmark", local: [0, 0, 0] },
    })), frames, symmetry);
    assert.ok(admitted.success);
    const [arm, hand, finger] = admitted.value;
    assert.ok(arm && hand && finger);
    assert.equal(finger.ancestor, hand);
    assert.equal(hand.ancestor, arm);
    const inHand = finger.toParent([0, 0, 0]);
    const inArm = hand.toParent(inHand);
    const figure = arm.toParent(inArm);
    assert.ok(vclose(figure, [joints.index1[0], joints.index1[1], -joints.index1[2]], 1e-12));
    assert.ok(vclose(finger.local(figure), [0, 0, 0], 1e-12));
  });

  test("produces parent-first, orthonormal, right-handed ISB frames for every segment", () => {
    const { joints, landmarks, params } = syntheticInputs();
    const segments: ReturnType<typeof buildHumanSegmentFrames>[number][] = buildHumanSegmentFrames(
      joints,
      landmarks,
      params,
      buildSyntheticEye,
      buildSyntheticMouth,
    );
    const seen: Set<string> = new Set();
    for (const seg of segments) {
      if (seg.parent !== null) assert.ok(seen.has(seg.parent), seg.name);
      seen.add(seg.name);
      const [x, y, z] = seg.frame.axes;
      for (const axis of [x, y, z]) {
        assert.ok(nclose(Math.hypot(axis[0], axis[1], axis[2]), 1, 1e-12));
      }
      assert.ok(nclose(x[0] * y[0] + x[1] * y[1] + x[2] * y[2], 0, 1e-12));
      assert.ok(nclose(y[0] * z[0] + y[1] * z[1] + y[2] * z[2], 0, 1e-12));
      assert.ok(nclose(z[0] * x[0] + z[1] * x[1] + z[2] * x[2], 0, 1e-12));
      assert.ok(nclose(determinant(seg.frame.axes), 1, 1e-12));
    }
    const byName: Map<string, ReturnType<typeof buildHumanSegmentFrames>[number]> = new Map(
      segments.map((s) => [s.name, s]),
    );
    // Pelvis MIDH origin keeps z = 0; thorax origin equals suprasternale; head origin is bitragion midpoint.
    assert.ok(vclose(byName.get("pelvis")!.frame.origin, [10, 900, 0], 1e-12));
    assert.ok(
      vclose(byName.get("thorax")!.frame.origin, landmarks.suprasternale, 1e-12),
    );
    assert.ok(vclose(byName.get("head")!.frame.origin, [5, 1560, 0], 1e-12));
    // Breast frame origin stands exactly breastOriginDepthMm from breastRoot along breast normal.
    const breastOrigin: AutoMovieVector3Tuple =
      byName.get("breast")!.frame.origin;
    const dist: number = Math.hypot(
      breastOrigin[0] - joints.breastRoot[0],
      breastOrigin[1] - joints.breastRoot[1],
      breastOrigin[2] - joints.breastRoot[2],
    );
    assert.ok(nclose(dist, params.breastOriginDepthMm, 1e-12));
  });

  test("refuses non-positive breast depth, zero auricle normal, or degenerate plate", () => {
    const { joints, landmarks, params } = syntheticInputs();
    assert.ok(
      throwsError(
        () =>
          buildHumanSegmentFrames(
            joints,
            landmarks,
            { ...params, breastOriginDepthMm: 0 },
            buildSyntheticEye,
            buildSyntheticMouth,
          ),
        "positive breastOriginDepthMm",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanSegmentFrames(
            joints,
            landmarks,
            { ...params, auriclePlaneNormal: [0, 0, 0] },
            buildSyntheticEye,
            buildSyntheticMouth,
          ),
        "non-zero auriclePlaneNormal",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanSegmentFrames(
            { ...joints, plate: [[0, 1500, 70]] },
            landmarks,
            params,
            buildSyntheticEye,
            buildSyntheticMouth,
          ),
        "at least two auricle plate centres",
      ),
    );
  });
});

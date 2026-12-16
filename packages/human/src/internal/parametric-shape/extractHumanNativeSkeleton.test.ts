import assert from "node:assert/strict";

import { nclose, throwsError } from "@automovie/config";
import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../generation/body/surface/AutoMovieHumanConicSection";
import { AutoMovieHumanF1 } from "../native-body/f1/AutoMovieHumanF1";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { humanF1NativeCalibrationRatio } from "../calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanConicLoftAxis } from "../conic/conic-loft/humanConicLoftAxis";
import type { IHumanEyeConstructionParams } from "../head/eye-construction/IHumanEyeConstructionParams";
import { readHumanEyeChamberLandmarks } from "../head/eye-construction/readHumanEyeChamberLandmarks";
import { humanSegmentFrameUnit } from "../kinematics/segment-frame/humanSegmentFrameUnit";
import { humanF1NativePathTrunk } from "../native-body/f1-native-path/humanF1NativePathTrunk";
import { humanF1PlacementFrame } from "../native-body/f1-placement/humanF1PlacementFrame";
import { buildHumanWallScaleProfile } from "../native-body/native-scaling/buildHumanWallScaleProfile";
import { computeHumanEyeChamberShift } from "../native-body/native-scaling/computeHumanEyeChamberShift";
import { humanF1TrunkLengthMap } from "../trunk/f1-trunk-length/humanF1TrunkLengthMap";
import { humanF1TrunkLengthPreimage } from "../trunk/f1-trunk-length/humanF1TrunkLengthPreimage";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import type { IHumanNativeSkeletonReference } from "./IHumanNativeSkeletonReference";
import { AutoMovieHumanParametricShape } from "../../skeleton/body/AutoMovieHumanParametricShape";
import { syncHumanParametricSkeleton } from "./syncHumanParametricSkeleton";

/**
 * Complete synthetic material inputs with round numbers, after
 * resolveHumanEngineeringCases.test.ts's fixture precedent. No specimen
 * constants: the test verifies only universal mathematical and synchronization
 * invariants independent of any single specimen.
 */
function createSyntheticFields(): IAutoMovieHumanF1NativeLaw.IFields {
  return {
    hipJointCentreBreadth: 180,
    breastProjection: 40,
    wall: {
      hipSkin: { depth: 200, breadth: 320 },
      omphalionWall: { depth: 180, breadth: 260 },
      underbustWall: { depth: 190, breadth: 270 },
      bustWall: { depth: 210, breadth: 280 },
      neckSkin: { depth: 100, breadth: 105 },
      headSkin: { depth: 185, breadth: 145 },
    },
    roots: {
      arm: { depth: 95, breadth: 90 },
      leg: { depth: 150, breadth: 155 },
      breast: { depth: 110, breadth: 120 },
      nose: { depth: 30, breadth: 32 },
    },
    arm: {
      upperArm: { depth: 85, breadth: 80 },
      elbow: { depth: 65, breadth: 68 },
      forearm: { depth: 70, breadth: 72 },
      wrist: { depth: 42, breadth: 54 },
    },
    leg: {
      knee: { depth: 105, breadth: 100 },
      calf: { depth: 108, breadth: 106 },
      ankle: { depth: 75, breadth: 64 },
    },
    extremities: {
      hand: { depth: 28, breadth: 78 },
      finger: { depth: 15, breadth: 16 },
      foot: { depth: 70, breadth: 92 },
      toe: { depth: 18, breadth: 20 },
    },
    lengths: {
      pelvisToThorax: 430,
      thoraxToHead: 210,
      headHeight: 225,
      upperArm: 280,
      forearm: 240,
      thigh: 400,
      shank: 380,
      handLength: 175,
      handBreadth: 78,
      footLength: 245,
      footBreadth: 92,
      phalanges: {
        "finger.index": [38, 22, 16],
      },
    },
  };
}

/**
 * Synthetic vertical trunk family anchored on a frame map's pelvis-to-crown
 * axis, with round dimensions and no specimen constants.
 */
function createSyntheticTrunkFamily(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  headHeightMm: number,
): IAutoMovieHumanConicLoft.IFamily {
  const pelvis: IAutoMovieHumanSegmentFrame = frames.get("pelvis")!;
  const head: IAutoMovieHumanSegmentFrame = frames.get("head")!;
  const floorOrigin: AutoMovieVector3Tuple = [
    pelvis.origin[0],
    pelvis.origin[1] - 120,
    0,
  ];
  const crownOrigin: AutoMovieVector3Tuple = [
    head.origin[0],
    head.origin[1] + headHeightMm,
    0,
  ];
  const knots: number[] = [0, 200, 450, 700, 900];
  const rows: number[][] = [
    knots.map((): number => 90),
    knots.map((): number => 0),
    knots.map((): number => 0),
    knots.map((): number => 120),
    knots.map((): number => -90),
    knots.map((): number => 0),
    knots.map((): number => 0),
    knots.map((): number => -120),
    knots.map((): number => 0.4142),
    knots.map((): number => 0.4142),
    knots.map((): number => 0.4142),
    knots.map((): number => 0.4142),
  ];
  return {
    name: "trunk",
    centres: [floorOrigin, crownOrigin],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values: rows,
  };
}

/** Synthetic eye construction parameters with round biometric dimensions (mm). */
function createSyntheticEyeParams(): IHumanEyeConstructionParams {
  return {
    globeDiameterMm: 24,
    apexRecessionMm: 0.25,
    equatorRecessionMm: 1.0,
    posteriorRecessionMm: 1.2,
    limbalWidthMm: 3.5,
    visibleCapAdvanceMm: 0.6,
    capBlendMm: 4,
    conjunctivalGapMm: 0.4,
    eyelidPort: {
      referenceCanthalSpanMm: 30,
      rimCentreMm: [-2, 1],
      columns: 32,
      rows: 8,
      railScanMm: 0.2,
      hostArches: {
        tipFilletMm: 0.2,
        medialTipFilletMm: 0.2,
        lateralTipFilletMm: 0.15,
        upper: [
          [-10, 0],
          [0, 3],
          [10, 0],
        ],
        lower: [
          [-10, 0],
          [0, -4],
          [10, 0],
        ],
      },
      marginShelf: {
        upperMarginThicknessMm: 2.0,
        lowerMarginThicknessMm: 1.8,
        upperRecessMm: 0.5,
        lowerRecessMm: 0.6,
        canthalRecessMm: 0.15,
        shelfSquareness: 0.25,
        canthalFadeRad: 0.4,
      },
    },
  };
}

/**
 * Reference eye and ear placement on the synthetic straight trunk, built
 * directly from `buildHumanWallScaleProfile`, `humanF1TrunkLengthMap`,
 * `readHumanEyeChamberLandmarks`, and `computeHumanEyeChamberShift`.
 */
function oracleEyeShiftedFrames(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  zero: IAutoMovieHumanF1NativeLaw.IFields,
  originalFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  originalTrunk: IAutoMovieHumanConicLoft.IFamily,
  boneFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  placedTrunk: IAutoMovieHumanConicLoft.IFamily,
  eyeParams: IHumanEyeConstructionParams,
): Map<string, IAutoMovieHumanSegmentFrame> {
  const trunkAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(originalTrunk);
  const trunkFrame: IAutoMovieLoftSectionFrame = trunkAxis.at(0);
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieCoreSolidVector.cross(trunkFrame.v, trunkFrame.u),
  );
  const shoulderStation: number = AutoMovieCoreSolidVector.dot(
    AutoMovieCoreSolidVector.sub(
      humanF1PlacementFrame("humerus", originalFrames).origin,
      trunkFrame.origin,
    ),
    tangent,
  );
  const shoulderRatio: number =
    humanF1PlacementFrame("humerus", boneFrames).origin[2] /
    humanF1PlacementFrame("humerus", originalFrames).origin[2];
  const wall: (station: number) => AutoMovieVector2Tuple =
    buildHumanWallScaleProfile(
      HUMAN_F1_NATIVE_CALIBRATION_WALL.map(
        ([name, station]): readonly [number, AutoMovieVector2Tuple] => [
          station,
          humanF1NativeCalibrationRatio(fields.wall[name], zero.wall[name]),
        ],
      ),
      shoulderStation,
      shoulderRatio,
    );
  const crown: AutoMovieVector3Tuple = placedTrunk
    .centres[1]! as AutoMovieVector3Tuple;
  const trunkMap = humanF1TrunkLengthMap(boneFrames, crown);
  const trunkPath: IAutoMovieViewAxis.IAxis = humanF1NativePathTrunk(
    placedTrunk,
    boneFrames,
  );
  const personSkinPoint = (
    point: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple => {
    const origin: AutoMovieVector3Tuple = trunkPath.at(0).origin;
    const along: AutoMovieVector3Tuple = humanSegmentFrameUnit(
      AutoMovieCoreSolidVector.sub(trunkPath.at(1).origin, origin),
    );
    // The physical origin of material section zero need not be the floor.
    // Recover absolute distance from the plane through the placed floor.
    const projected: number = AutoMovieCoreSolidVector.dot(
      AutoMovieCoreSolidVector.sub(point, origin),
      along,
    );
    const s: number = humanF1TrunkLengthPreimage(trunkMap, trunkMap(0) + projected);
    const f: IAutoMovieLoftSectionFrame = trunkPath.at(s);
    const [a, b]: AutoMovieVector2Tuple = wall(s);
    const local: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
      point,
      f.origin,
    );
    return AutoMovieCoreSolidVector.add(
      point,
      AutoMovieCoreSolidVector.add(
        AutoMovieCoreSolidVector.scale(
          f.u,
          (a - 1) * AutoMovieCoreSolidVector.dot(local, f.u),
        ),
        AutoMovieCoreSolidVector.scale(
          f.v,
          (b - 1) * AutoMovieCoreSolidVector.dot(local, f.v),
        ),
      ),
    );
  };
  const [apex, lens]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple] =
    readHumanEyeChamberLandmarks({ frames: boneFrames }, eyeParams);
  const headForward: AutoMovieVector3Tuple = humanF1PlacementFrame(
    "head",
    boneFrames,
  ).axes[0];
  const eyeShift: AutoMovieVector3Tuple = computeHumanEyeChamberShift(
    apex,
    lens,
    personSkinPoint,
    headForward,
  );
  const eye: IAutoMovieHumanSegmentFrame = humanF1PlacementFrame(
    "eye",
    boneFrames,
  );
  // Tragion is the external ear origin. Its wall displacement is independent
  // of the more anterior chamber selection and the first helix section.
  const ear: IAutoMovieHumanSegmentFrame = humanF1PlacementFrame("ear", boneFrames);
  return new Map(boneFrames).set("ear", {
    ...ear,
    origin: personSkinPoint(ear.origin),
  }).set("eye", {
    ...eye,
    origin: AutoMovieCoreSolidVector.add(eye.origin, eyeShift),
  });
}

/**
 * Lightweight `IPrepared` hook that runs `AutoMovieHumanF1.nativeFrom`'s real
 * skeleton chain (`chain` -> `hipSupport` -> `resolve` -> `frames`) and then
 * applies the real closed-form eye-chamber shift without running B-rep lofting.
 */
function createNativeEyeOraclePrepared(
  zero: IAutoMovieHumanF1NativeLaw.IFields,
  originalFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  originalTrunk: IAutoMovieHumanConicLoft.IFamily,
  eyeParams: IHumanEyeConstructionParams,
): IAutoMovieHumanF1NativeLaw.IPrepared {
  return {
    fields: zero,
    calibration: {
      nativeSourceReadAttempts: 0,
      originalProjection: {
        point0ReadAttempts: 0,
        axis2ReadAttempts: 0,
      },
      milliseconds: 0,
    },
    apply: (
      next: IAutoMovieHumanF1NativeLaw.IFields,
      bone: IAutoMovieHumanF1.IAssembly,
    ): IAutoMovieHumanF1.IAssembly => {
      const placedTrunk: IAutoMovieHumanConicLoft.IFamily =
        createSyntheticTrunkFamily(bone.frames, next.lengths.headHeight);
      const frames: Map<string, IAutoMovieHumanSegmentFrame> =
        oracleEyeShiftedFrames(
          next,
          zero,
          originalFrames,
          originalTrunk,
          bone.frames,
          placedTrunk,
          eyeParams,
        );
      return { ...bone, frames };
    },
    tapeFamilies: (): IAutoMovieHumanF1NativeLaw.ITapeFamilies => {
      throw new Error("tapeFamilies is unused by skeleton extraction tests");
    },
  };
}

/** Worst joint-centre error in millimetres between two frames. */
function originErrorMm(
  a: IAutoMovieHumanSegmentFrame,
  b: IAutoMovieHumanSegmentFrame,
): number {
  return Math.hypot(
    a.origin[0] - b.origin[0],
    a.origin[1] - b.origin[1],
    a.origin[2] - b.origin[2],
  );
}

/** Worst absolute component error between two frames' unit axes. */
function axesError(
  a: IAutoMovieHumanSegmentFrame,
  b: IAutoMovieHumanSegmentFrame,
): number {
  let worst: number = 0;
  for (let axis: number = 0; axis < 3; ++axis)
    for (let row: number = 0; row < 3; ++row)
      worst = Math.max(
        worst,
        Math.abs(a.axes[axis]![row]! - b.axes[axis]![row]!),
      );
  return worst;
}

describe("extractHumanNativeSkeleton", () => {
  test("recover the bilateral hip span and refuse a non-finite or unrepresentable half-span", (): void => {
    const base: ReturnType<typeof createSyntheticFields> = createSyntheticFields();
    function readSpan(breadth: number): number {
      const rest: ReturnType<typeof AutoMovieHumanParametricShape.extractSkeleton> =
        AutoMovieHumanParametricShape.extractSkeleton({ ...base, hipJointCentreBreadth: breadth });
      for (const joint of rest.chain)
        if (joint.name === "femur")
          return 2 * Math.abs(joint.offset[2]);
      throw new Error("missing femoral support");
    }
    // Reflection doubles the lateral distance in the pelvis frame. A binary
    // scale by two recovers each normal span within one ulp in millimetres.
    for (const breadth of [145.75, 189.125, 800])
      assert.ok(nclose(readSpan(breadth), breadth, Number.EPSILON * breadth));
    for (const breadth of [NaN, Infinity, -Infinity, Number.MIN_VALUE, 0, -1, 801])
      assert.ok(
        throwsError(() => readSpan(breadth), "hipJointCentreBreadth"),
        "accepted " + String(breadth) + " mm",
      );
  });

  test("reproduces the native path's chain-composed rest frames bit-identically", () => {
    const base: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const baseRest = AutoMovieHumanParametricShape.extractSkeleton(base);
    const originalTrunk: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticTrunkFamily(baseRest.frames, base.lengths.headHeight);
    const eyeParams: IHumanEyeConstructionParams = createSyntheticEyeParams();
    const prepared: IAutoMovieHumanF1NativeLaw.IPrepared =
      createNativeEyeOraclePrepared(
        base,
        baseRest.frames,
        originalTrunk,
        eyeParams,
      );

    const reference: IHumanNativeSkeletonReference = {
      zero: base,
      original: { frames: baseRest.frames, body: { trunk: originalTrunk } },
      eyeParams,
      reposeTrunk: (
        _prior: IAutoMovieHumanConicLoft.IFamily,
        frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
        next: IAutoMovieHumanF1NativeLaw.IFields,
      ): IAutoMovieHumanConicLoft.IFamily =>
        createSyntheticTrunkFamily(frames, next.lengths.headHeight),
    };
    const variants: IAutoMovieHumanF1NativeLaw.IFields[] = [
      base,
      {
        ...base,
        lengths: { ...base.lengths, thigh: 410, shank: 375 },
      },
      {
        ...base,
        lengths: { ...base.lengths, pelvisToThorax: 440, thoraxToHead: 205 },
      },
      {
        ...base,
        hipJointCentreBreadth: 168,
      },
      {
        ...base,
        wall: {
          ...base.wall,
          bustWall: { depth: 220, breadth: 290 },
          hipSkin: { depth: 208, breadth: 330 },
        },
      },
      {
        ...base,
        hipJointCentreBreadth: 186,
        breastProjection: 44,
        wall: { ...base.wall, neckSkin: { depth: 104, breadth: 108 } },
        arm: { ...base.arm, upperArm: { depth: 88, breadth: 83 } },
        lengths: {
          ...base.lengths,
          thigh: 404,
          upperArm: 284,
          forearm: 236,
          headHeight: 229,
        },
      },
    ];

    const MICRON_IN_MM: number = 1e-3;
    let worstOrigin: number = 0;
    let worstAxes: number = 0;
    for (const fields of variants) {
      const bare: ReturnType<typeof AutoMovieHumanParametricShape.extractSkeleton> =
        AutoMovieHumanParametricShape.extractSkeleton(fields);
      // Capture every unmodified joint before either skin attachment moves.
      const unseated: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.nativeFrom(
        fields,
        {
          ...prepared,
          apply: (
            _fields: IAutoMovieHumanF1NativeLaw.IFields,
            bone: IAutoMovieHumanF1.IAssembly,
          ): IAutoMovieHumanF1.IAssembly => bone,
        },
      );
      assert.equal(bare.frames.size, unseated.frames.size);
      for (const [name, frame] of bare.frames) {
        const expected: IAutoMovieHumanSegmentFrame | undefined =
          unseated.frames.get(name);
        assert.ok(expected !== undefined, `missing bone frame ${name}`);
        assert.ok(nclose(originErrorMm(frame, expected), 0, 0));
        assert.ok(nclose(axesError(frame, expected), 0, 0));
        // Both readers perform identical chain composition. Require signed
        // zero agreement as part of the stored frame representation as well.
        for (const [i, coordinate] of frame.origin.entries()) {
          assert.ok(Object.is(coordinate, expected.origin[i]));
          for (const [j, element] of frame.axes[i]!.entries())
            assert.ok(Object.is(element, expected.axes[i]![j]));
        }
      }
      const extraction: ReturnType<typeof AutoMovieHumanParametricShape.extractSkeleton> =
        AutoMovieHumanParametricShape.extractSkeleton(fields, reference);
      const assembly: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.nativeFrom(
        fields,
        prepared,
      );

      assert.deepEqual(
        [...extraction.frames.keys()].sort((a: string, b: string): number =>
          a.localeCompare(b),
        ),
        [...assembly.frames.keys()].sort((a: string, b: string): number =>
          a.localeCompare(b),
        ),
      );

      for (const [name, frame] of extraction.frames) {
        const other: IAutoMovieHumanSegmentFrame | undefined =
          assembly.frames.get(name);
        assert.ok(other !== undefined, `missing frame ${name}`);
        worstOrigin = Math.max(worstOrigin, originErrorMm(frame, other));
        worstAxes = Math.max(worstAxes, axesError(frame, other));
        assert.ok(
          originErrorMm(frame, other) < MICRON_IN_MM,
          `joint centre ${name} diverged by ${originErrorMm(frame, other)} mm`,
        );
        assert.ok(
          axesError(frame, other) < 1e-9,
          `frame axes ${name} diverged by ${axesError(frame, other)}`,
        );
      }
    }
    // Both compositions execute the exact same chain/placement arithmetic in
    // the same order; worst error over unchanged chain frames is strictly zero.
    assert.ok(
      worstOrigin === 0,
      `expected bit-identical origins, got ${worstOrigin}`,
    );
    assert.ok(worstAxes === 0, `expected bit-identical axes, got ${worstAxes}`);
  });

  test("matches real eye-chamber shift bit-identically and synchronizes leftEye, rightEye and head OC-C2 pivot within 1e-6 m", () => {
    const base: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const baseRest = AutoMovieHumanParametricShape.extractSkeleton(base);
    const originalTrunk: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticTrunkFamily(baseRest.frames, base.lengths.headHeight);
    const eyeParams: IHumanEyeConstructionParams = createSyntheticEyeParams();
    const reference: IHumanNativeSkeletonReference = {
      zero: base,
      original: {
        frames: baseRest.frames,
        body: { trunk: originalTrunk },
      },
      eyeParams,
      reposeTrunk: (
        _prior: IAutoMovieHumanConicLoft.IFamily,
        frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
        next: IAutoMovieHumanF1NativeLaw.IFields,
      ): IAutoMovieHumanConicLoft.IFamily =>
        createSyntheticTrunkFamily(frames, next.lengths.headHeight),
    };
    const prepared: IAutoMovieHumanF1NativeLaw.IPrepared =
      createNativeEyeOraclePrepared(
        base,
        baseRest.frames,
        originalTrunk,
        eyeParams,
      );

    const variants: IAutoMovieHumanF1NativeLaw.IFields[] = [
      base,
      // Cranial wall expansion (anchors eye chamber to deeper lens shift)
      {
        ...base,
        wall: {
          ...base.wall,
          headSkin: { depth: 208, breadth: 160 },
        },
      },
      // Cranial wall contraction (retracts eye chamber with corneal apex)
      {
        ...base,
        wall: {
          ...base.wall,
          headSkin: { depth: 166, breadth: 132 },
        },
      },
      // Combined stature + cranial wall + limb tissue edits
      {
        ...base,
        hipJointCentreBreadth: 186,
        breastProjection: 44,
        wall: {
          ...base.wall,
          bustWall: { depth: 222, breadth: 294 },
          neckSkin: { depth: 104, breadth: 108 },
          headSkin: { depth: 198, breadth: 154 },
        },
        arm: { ...base.arm, upperArm: { depth: 88, breadth: 83 } },
        lengths: {
          ...base.lengths,
          pelvisToThorax: 448,
          thoraxToHead: 218,
          thigh: 404,
          upperArm: 284,
          forearm: 236,
          headHeight: 232,
        },
      },
    ];

    const MICRON_IN_MM: number = 1e-3;
    const baseHead: IAutoMovieHumanSegmentFrame = baseRest.frames.get("head")!;
    const syntheticJaw: IHumanJawRig = {
      pivot: [
        baseHead.origin[0] / 1000 + 0.01,
        baseHead.origin[1] / 1000 - 0.03,
        0,
      ],
      incisor: [
        baseHead.origin[0] / 1000 + 0.08,
        baseHead.origin[1] / 1000 - 0.07,
        0,
      ],
      facialJaw: [
        baseHead.origin[0] / 1000 + 0.025,
        baseHead.origin[1] / 1000 - 0.045,
        0,
      ],
      headTurn: 0,
      reach: 0.08,
      flexionLimit: 35,
      channels: [],
    };

    let worstOrigin: number = 0;
    let worstAxes: number = 0;
    let sawNonZeroEyeShift: boolean = false;
    let sawNonZeroTragionShift: boolean = false;
    let sawNonZeroHeadPivotShift: boolean = false;
    const baseDerived = deriveHumanSkinSkeleton(baseRest.frames, syntheticJaw);
    const baseHeadLocalY: number =
      baseDerived.skeleton.bones.find((b) => b.bone === "head")!.rest
        .translation.y;

    for (const fields of variants) {
      const extraction = AutoMovieHumanParametricShape.extractSkeleton(fields, reference);
      const assembly: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.nativeFrom(
        fields,
        prepared,
      );

      assert.deepEqual(
        [...extraction.frames.keys()].sort((a: string, b: string): number =>
          a.localeCompare(b),
        ),
        [...assembly.frames.keys()].sort((a: string, b: string): number =>
          a.localeCompare(b),
        ),
      );

      // Verify EVERY segment frame INCLUDING "eye" (no skipping eye!).
      for (const [name, frame] of extraction.frames) {
        const other: IAutoMovieHumanSegmentFrame | undefined =
          assembly.frames.get(name);
        assert.ok(other !== undefined, `missing frame ${name}`);
        const oErr: number = originErrorMm(frame, other);
        const aErr: number = axesError(frame, other);
        worstOrigin = Math.max(worstOrigin, oErr);
        worstAxes = Math.max(worstAxes, aErr);
        assert.ok(
          oErr < MICRON_IN_MM,
          `joint centre ${name} diverged by ${oErr} mm`,
        );
        assert.ok(aErr < 1e-9, `frame axes ${name} diverged by ${aErr}`);
      }

      // Verify derived leftEye, rightEye, and head OC-C2 pivot match direct
      // deriveHumanSkinSkeleton on the oracle frames within 1e-6 m.
      const synced = syncHumanParametricSkeleton(
        extraction.frames,
        syntheticJaw,
        baseRest.frames,
      );
      const direct = deriveHumanSkinSkeleton(assembly.frames, synced.jaw);
      for (const boneName of ["head", "leftEye", "rightEye"] as const) {
        const directBone = direct.skeleton.bones.find(
          (b) => b.bone === boneName,
        )!;
        const syncedTransform = synced.restTransforms[boneName]!;
        const driftM: number = Math.hypot(
          syncedTransform.translation.x - directBone.rest.translation.x,
          syncedTransform.translation.y - directBone.rest.translation.y,
          syncedTransform.translation.z - directBone.rest.translation.z,
        );
        assert.ok(
          driftM < 1e-6,
          `${boneName} rest translation diverged by ${driftM} m`,
        );
      }

      if (fields.wall.headSkin.depth !== base.wall.headSkin.depth) {
        const boneFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame> =
          AutoMovieHumanParametricShape.extractSkeleton(fields).frames;
        const eyeShiftMm: number = originErrorMm(
          extraction.frames.get("eye")!,
          boneFrames.get("eye")!,
        );
        if (originErrorMm(extraction.frames.get("ear")!, boneFrames.get("ear")!) > 0)
          sawNonZeroTragionShift = true;
        assert.ok(
          eyeShiftMm > 0.5,
          `wall.headSkin change must shift eye chamber, got ${eyeShiftMm} mm`,
        );
        sawNonZeroEyeShift = true;
        if (fields.lengths.pelvisToThorax === base.lengths.pelvisToThorax) {
          const headYDeltaM: number = Math.abs(
            synced.restTransforms.head!.translation.y - baseHeadLocalY,
          );
          assert.ok(
            headYDeltaM > 1e-4,
            `wall.headSkin eye shift must couple into head OC-C2 pivot, got ${headYDeltaM} m`,
          );
          sawNonZeroHeadPivotShift = true;
        }
      }
    }
    assert.ok(
      worstOrigin === 0,
      `expected bit-identical origins including eye-chamber shift, got ${worstOrigin}`,
    );
    assert.ok(
      worstAxes === 0,
      `expected bit-identical axes including eye-chamber shift, got ${worstAxes}`,
    );
    assert.equal(sawNonZeroTragionShift, true);
    assert.equal(sawNonZeroEyeShift, true);
    assert.equal(sawNonZeroHeadPivotShift, true);
  });

  test("non-cranial tissue fields leave skeleton frames bit-identical even with eye coupling enabled", () => {
    const base: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const baseRest = AutoMovieHumanParametricShape.extractSkeleton(base);
    const originalTrunk: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticTrunkFamily(baseRest.frames, base.lengths.headHeight);
    const reference: IHumanNativeSkeletonReference = {
      zero: base,
      original: {
        frames: baseRest.frames,
        body: { trunk: originalTrunk },
      },
      eyeParams: createSyntheticEyeParams(),
      reposeTrunk: (
        _prior: IAutoMovieHumanConicLoft.IFamily,
        frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
        next: IAutoMovieHumanF1NativeLaw.IFields,
      ): IAutoMovieHumanConicLoft.IFamily =>
        createSyntheticTrunkFamily(frames, next.lengths.headHeight),
    };
    const nonCranialTissueOnly: IAutoMovieHumanF1NativeLaw.IFields = {
      ...base,
      breastProjection: 52,
      wall: {
        ...base.wall,
        hipSkin: { depth: 214, breadth: 336 },
        omphalionWall: { depth: 176, breadth: 252 },
        underbustWall: { depth: 196, breadth: 276 },
        bustWall: { depth: 224, breadth: 296 },
      },
      roots: {
        arm: { depth: 99, breadth: 94 },
        leg: { depth: 158, breadth: 162 },
        breast: { depth: 116, breadth: 126 },
        nose: { depth: 31, breadth: 34 },
      },
      arm: {
        upperArm: { depth: 90, breadth: 85 },
        elbow: { depth: 68, breadth: 71 },
        forearm: { depth: 74, breadth: 76 },
        wrist: { depth: 44, breadth: 57 },
      },
      leg: {
        knee: { depth: 110, breadth: 104 },
        calf: { depth: 113, breadth: 110 },
        ankle: { depth: 78, breadth: 67 },
      },
      extremities: {
        hand: { depth: 30, breadth: 82 },
        finger: { depth: 16, breadth: 17 },
        foot: { depth: 73, breadth: 96 },
        toe: { depth: 19, breadth: 21 },
      },
    };
    const before = AutoMovieHumanParametricShape.extractSkeleton(base, reference);
    assert.doesNotThrow(() => AutoMovieHumanParametricShape.extractSkeleton(base, {
      ...reference,
      reposeTrunk: (): never => { throw new Error("unexpected neutral placement"); },
    }));
    const after = AutoMovieHumanParametricShape.extractSkeleton(nonCranialTissueOnly, reference);
    assert.deepEqual(
      [...after.frames.keys()].sort((a: string, b: string): number =>
        a.localeCompare(b),
      ),
      [...before.frames.keys()].sort((a: string, b: string): number =>
        a.localeCompare(b),
      ),
    );
    for (const [name, frame] of before.frames) {
      const other: IAutoMovieHumanSegmentFrame = after.frames.get(name)!;
      assert.ok(
        originErrorMm(frame, other) === 0 && axesError(frame, other) === 0,
        `non-cranial tissue edits must leave ${name} bit-identical`,
      );
    }
  });

  test("synchronizes 55-bone restTransforms and transports jaw pivot, incisor, and facialJaw rigidly with head", () => {
    const base: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const taller: IAutoMovieHumanF1NativeLaw.IFields = {
      ...base,
      lengths: {
        ...base.lengths,
        pelvisToThorax: 465,
        thoraxToHead: 225,
        thigh: 425,
      },
    };
    const baseRest = AutoMovieHumanParametricShape.extractSkeleton(base);
    const tallerRest = AutoMovieHumanParametricShape.extractSkeleton(taller);
    const baseHead: IAutoMovieHumanSegmentFrame = baseRest.frames.get("head")!;
    const syntheticJaw: IHumanJawRig = {
      pivot: [
        baseHead.origin[0] / 1000 + 0.01,
        baseHead.origin[1] / 1000 - 0.03,
        0,
      ],
      incisor: [
        baseHead.origin[0] / 1000 + 0.08,
        baseHead.origin[1] / 1000 - 0.07,
        0,
      ],
      facialJaw: [
        baseHead.origin[0] / 1000 + 0.024,
        baseHead.origin[1] / 1000 - 0.042,
        0.003,
      ],
      headTurn: 0,
      reach: 0.08,
      flexionLimit: 35,
      channels: [],
    };

    const neutralSync = syncHumanParametricSkeleton(
      baseRest.frames,
      syntheticJaw,
      baseRest.frames,
    );
    const directNeutral = deriveHumanSkinSkeleton(baseRest.frames, syntheticJaw);
    assert.equal(
      Object.keys(neutralSync.restTransforms).length,
      directNeutral.skeleton.bones.length,
    );
    assert.strictEqual(neutralSync.jaw, syntheticJaw);
    for (const bone of directNeutral.skeleton.bones) {
      const synced = neutralSync.restTransforms[bone.bone]!;
      assert.equal(synced.translation.x, bone.rest.translation.x);
      assert.equal(synced.translation.y, bone.rest.translation.y);
      assert.equal(synced.translation.z, bone.rest.translation.z);
    }

    const tallerSync = syncHumanParametricSkeleton(
      tallerRest.frames,
      syntheticJaw,
      baseRest.frames,
    );
    const tallerHead: IAutoMovieHumanSegmentFrame =
      tallerRest.frames.get("head")!;
    const headShiftM: AutoMovieVector3Tuple = [
      (tallerHead.origin[0] - baseHead.origin[0]) / 1000,
      (tallerHead.origin[1] - baseHead.origin[1]) / 1000,
      (tallerHead.origin[2] - baseHead.origin[2]) / 1000,
    ];
    assert.ok(
      Math.hypot(...headShiftM) > 0.05,
      "taller trunk/thigh must move head frame significantly",
    );

    // Every jaw landmark (pivot, incisor, AND facialJaw) must translate rigidly
    // with the head frame within 1e-9 m.
    for (const field of ["pivot", "incisor", "facialJaw"] as const) {
      const moved: AutoMovieVector3Tuple = tallerSync.jaw[field];
      const expected: AutoMovieVector3Tuple = [
        syntheticJaw[field][0] + headShiftM[0],
        syntheticJaw[field][1] + headShiftM[1],
        syntheticJaw[field][2] + headShiftM[2],
      ];
      const errM: number = Math.hypot(
        moved[0] - expected[0],
        moved[1] - expected[1],
        moved[2] - expected[2],
      );
      assert.ok(
        errM < 1e-9,
        `jaw.${field} rigid translation error was ${errM} m`,
      );
    }

    // Verify jaw.facialJaw also rotates rigidly when head.axes tilts.
    const angleRad: number = 0.25;
    const c: number = Math.cos(angleRad);
    const s: number = Math.sin(angleRad);
    const tiltedHead: IAutoMovieHumanSegmentFrame = {
      origin: [
        baseHead.origin[0] + 15,
        baseHead.origin[1] + 40,
        baseHead.origin[2] - 5,
      ],
      axes: [
        [c, s, 0],
        [-s, c, 0],
        [0, 0, 1],
      ],
    };
    const tiltedFrames: Map<string, IAutoMovieHumanSegmentFrame> = new Map(
      baseRest.frames,
    ).set("head", tiltedHead);
    const tiltedSync = syncHumanParametricSkeleton(
      tiltedFrames,
      syntheticJaw,
      baseRest.frames,
    );
    const localBefore = [
      syntheticJaw.facialJaw[0] - baseHead.origin[0] / 1000,
      syntheticJaw.facialJaw[1] - baseHead.origin[1] / 1000,
      syntheticJaw.facialJaw[2] - baseHead.origin[2] / 1000,
    ] as const;
    const dxAfter: number =
      tiltedSync.jaw.facialJaw[0] - tiltedHead.origin[0] / 1000;
    const dyAfter: number =
      tiltedSync.jaw.facialJaw[1] - tiltedHead.origin[1] / 1000;
    const dzAfter: number =
      tiltedSync.jaw.facialJaw[2] - tiltedHead.origin[2] / 1000;
    const [tx, ty, tz] = tiltedHead.axes;
    const localAfterX: number =
      dxAfter * tx[0] + dyAfter * tx[1] + dzAfter * tx[2];
    const localAfterY: number =
      dxAfter * ty[0] + dyAfter * ty[1] + dzAfter * ty[2];
    const localAfterZ: number =
      dxAfter * tz[0] + dyAfter * tz[1] + dzAfter * tz[2];
    assert.ok(
      Math.hypot(
        localAfterX - localBefore[0],
        localAfterY - localBefore[1],
        localAfterZ - localBefore[2],
      ) < 1e-9,
      "jaw.facialJaw must preserve exact head-local coordinates under SE(3) head motion",
    );

    const baseJawLocal = neutralSync.restTransforms.jaw!.translation;
    const tallerJawLocal = tallerSync.restTransforms.jaw!.translation;
    const jawDrift: number = Math.hypot(
      tallerJawLocal.x - baseJawLocal.x,
      tallerJawLocal.y - baseJawLocal.y,
      tallerJawLocal.z - baseJawLocal.z,
    );
    assert.ok(jawDrift < 1e-6, `jaw local offset drifted by ${jawDrift} m`);

    const baseHipsY: number = neutralSync.restTransforms.hips!.translation.y;
    const tallerHipsY: number = tallerSync.restTransforms.hips!.translation.y;
    assert.ok(
      Math.abs(tallerHipsY - baseHipsY) > 0.01,
      "thigh length change must move standing hips rest height",
    );
  });
});

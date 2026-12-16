import assert from "node:assert/strict";
import { Session } from "node:inspector/promises";

import { AutoMovieCoreConstruction, AutoMovieCoreGeometry, AutoMovieCoreLoftViewFullSource } from "@automovie/core";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1,
  IAutoMovieHumanF1NativeLaw,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewFullSource,
  IAutoMovieSignedMeshQueryHit,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../generation/body/surface/AutoMovieHumanConicSection";
import { AutoMovieHumanParametricShape } from "../../skeleton/body/AutoMovieHumanParametricShape";
import { transferHumanBodyWeights } from "../body-weights/transferHumanBodyWeights";
import { makeCylinderPart } from "../test/geometry/makeCylinderPart";
import { humanF1NativeCalibrationRatio } from "../calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanNativeCalipersRead } from "../calibration/native-calipers/humanNativeCalipersRead";
import { humanConicLoftAxis } from "../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftPartReflect } from "../conic/conic-loft/humanConicLoftPartReflect";
import { humanConicLoftSource } from "../conic/conic-loft/humanConicLoftSource";
import { humanNativeSourceLawCreate } from "../conic/native-source-law/humanNativeSourceLawCreate";
import type { IHumanEyeConstructionParams } from "../head/eye-construction/IHumanEyeConstructionParams";
import { humanF1NativePathCreate } from "../native-body/f1-native-path/humanF1NativePathCreate";
import { humanF1NativePathTrunk } from "../native-body/f1-native-path/humanF1NativePathTrunk";
import { buildHumanWallScaleProfile } from "../native-body/native-scaling/buildHumanWallScaleProfile";
import { reflectHumanViewAxis } from "../native-body/native-scaling/reflectHumanViewAxis";
import { humanNativeScaleProfileConstant } from "../shape-curves/native-scale-profile/humanNativeScaleProfileConstant";
import { humanNativeScaleProfileCreate } from "../shape-curves/native-scale-profile/humanNativeScaleProfileCreate";
import { humanNativeScaleProfileHandoff } from "../shape-curves/native-scale-profile/humanNativeScaleProfileHandoff";
import { humanNativeScaleProfileOf } from "../shape-curves/native-scale-profile/humanNativeScaleProfileOf";
import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import type { IHumanNativeModeACalibration } from "./IHumanNativeModeACalibration";
import type { IHumanNativeModeAConfig } from "./IHumanNativeModeAConfig";
import type { IHumanParametricShapeEvaluator } from "./IHumanParametricShapeEvaluator";
import type { IHumanParametricShapeFrame } from "./IHumanParametricShapeFrame";
import { computeHumanAreaWeightedNormals } from "./computeHumanAreaWeightedNormals";
import { humanPathRunsIdentity } from "../kinematics/path-runs/humanPathRunsIdentity";
import { prepareHumanModeAEvaluator } from "./prepareHumanModeAEvaluator";

const extractHumanNativeSkeleton: typeof AutoMovieHumanParametricShape.extractSkeleton =
  AutoMovieHumanParametricShape.extractSkeleton;
const prepareHumanNativeModeAAdapter: typeof AutoMovieHumanParametricShape.prepareNativeModeA =
  AutoMovieHumanParametricShape.prepareNativeModeA;

/** Full turn in radians. */
const TURN: number = 2 * Math.PI;

/**
 * Pure synthetic native fields with round dimensions (no specimen constants).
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
      headSkin: { depth: 184, breadth: 148 },
    },
    roots: {
      arm: { depth: 96, breadth: 90 },
      leg: { depth: 150, breadth: 154 },
      breast: { depth: 110, breadth: 120 },
      nose: { depth: 30, breadth: 32 },
    },
    arm: {
      upperArm: { depth: 84, breadth: 80 },
      elbow: { depth: 66, breadth: 68 },
      forearm: { depth: 70, breadth: 72 },
      wrist: { depth: 42, breadth: 54 },
    },
    leg: {
      knee: { depth: 104, breadth: 100 },
      calf: { depth: 108, breadth: 106 },
      ankle: { depth: 74, breadth: 64 },
    },
    extremities: {
      hand: { depth: 28, breadth: 78 },
      finger: { depth: 16, breadth: 16 },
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
 * Build a synthetic closed conic-loft family with specified depth/breadth
 * calipers at each knot station, using `AutoMovieHumanConicSection.limb(0)`.
 */
function createSyntheticConicFamily(params: {
  readonly name: string;
  readonly centres: AutoMovieVector3Tuple[];
  readonly halves: number[];
  readonly up: AutoMovieVector3Tuple;
  readonly knots: number[];
  readonly depthAt: (station: number) => number;
  readonly breadthAt: (station: number) => number;
}): IAutoMovieHumanConicLoft.IFamily {
  const { name, centres, halves, up, knots, depthAt, breadthAt } = params;
  const rows: number[][] = [
    knots.map((s: number): number => 0.5 * depthAt(s)),
    knots.map((): number => 0),
    knots.map((): number => 0),
    knots.map((s: number): number => 0.5 * breadthAt(s)),
    knots.map((s: number): number => -0.5 * depthAt(s)),
    knots.map((): number => 0),
    knots.map((): number => 0),
    knots.map((s: number): number => -0.5 * breadthAt(s)),
    knots.map((): number => 0.42),
    knots.map((): number => 0.43),
    knots.map((): number => 0.42),
    knots.map((): number => 0.43),
  ];
  return {
    name,
    centres,
    halves,
    up,
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values: rows,
  };
}

/** Synthetic calibration site table aligned to our synthetic conic families. */
const SYNTHETIC_CALIBRATION: Required<IHumanNativeModeACalibration> = {
  wall: [
    ["hipSkin", 100],
    ["omphalionWall", 260],
    ["underbustWall", 420],
    ["bustWall", 480],
    ["neckSkin", 680],
    ["headSkin", 800],
  ],
  arm: [
    ["upperArm", 140],
    ["elbow", 280],
    ["forearm", 360],
    ["wrist", 480],
  ],
  armEndMm: 480,
  armRootRails: [10, 12, 10, 12],
  leg: [
    ["knee", 390],
    ["calf", 520],
    ["ankle", 730],
  ],
  legRootRailMm: 10,
  extremities: {
    hand: 540,
    foot: 840,
  },
  footAxes: [
    [1, 0, 0],
    [0, 0, 1],
  ],
};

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
 * Build a complete synthetic reference assembly with trunk, arm, hand, leg,
 * finger, and toe conic loft families placed on extracted skeleton frames.
 */
function createSyntheticAssembly(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
): Pick<IAutoMovieHumanF1.IAssembly, "frames" | "body" | "digits"> {
  const { frames } = extractHumanNativeSkeleton(fields);
  const pelvis: IAutoMovieHumanSegmentFrame = frames.get("pelvis")!;
  const head: IAutoMovieHumanSegmentFrame = frames.get("head")!;
  const humerus: IAutoMovieHumanSegmentFrame = frames.get("humerus")!;
  const forearm: IAutoMovieHumanSegmentFrame = frames.get("forearm")!;
  const hand: IAutoMovieHumanSegmentFrame = frames.get("hand")!;
  const femur: IAutoMovieHumanSegmentFrame = frames.get("femur")!;
  const tibia: IAutoMovieHumanSegmentFrame = frames.get("tibia")!;
  const foot: IAutoMovieHumanSegmentFrame = frames.get("foot")!;

  const trunk: IAutoMovieHumanConicLoft.IFamily = createSyntheticConicFamily({
    name: "trunk",
    centres: [
      [pelvis.origin[0], pelvis.origin[1] - 100, 0],
      [head.origin[0], head.origin[1] + fields.lengths.headHeight, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    knots: [0, 100, 260, 420, 480, 680, 800, 900],
    depthAt: (s: number): number =>
      s <= 100
        ? fields.wall.hipSkin.depth
        : s <= 260
          ? fields.wall.omphalionWall.depth
          : s <= 420
            ? fields.wall.underbustWall.depth
            : s <= 480
              ? fields.wall.bustWall.depth
              : s <= 680
                ? fields.wall.neckSkin.depth
                : fields.wall.headSkin.depth,
    breadthAt: (s: number): number =>
      s <= 100
        ? fields.wall.hipSkin.breadth
        : s <= 260
          ? fields.wall.omphalionWall.breadth
          : s <= 420
            ? fields.wall.underbustWall.breadth
            : s <= 480
              ? fields.wall.bustWall.breadth
              : s <= 680
                ? fields.wall.neckSkin.breadth
                : fields.wall.headSkin.breadth,
  });

  const arm: IAutoMovieHumanConicLoft.IFamily = createSyntheticConicFamily({
    name: "arm",
    centres: [
      [humerus.origin[0], humerus.origin[1], humerus.origin[2]],
      [forearm.origin[0], forearm.origin[1], forearm.origin[2]],
      [hand.origin[0], hand.origin[1], hand.origin[2]],
    ],
    halves: [20],
    up: [1, 0, 0],
    knots: [0, 20, 140, 280, 360, 480],
    depthAt: (s: number): number =>
      s <= 40
        ? fields.roots.arm.depth
        : s <= 200
          ? fields.arm.upperArm.depth
          : s <= 310
            ? fields.arm.elbow.depth
            : s <= 420
              ? fields.arm.forearm.depth
              : fields.arm.wrist.depth,
    breadthAt: (s: number): number =>
      s <= 40
        ? fields.roots.arm.breadth
        : s <= 200
          ? fields.arm.upperArm.breadth
          : s <= 310
            ? fields.arm.elbow.breadth
            : s <= 420
              ? fields.arm.forearm.breadth
              : fields.arm.wrist.breadth,
  });

  const handEnd: AutoMovieVector3Tuple = [
    hand.origin[0],
    hand.origin[1] - fields.lengths.handLength,
    hand.origin[2],
  ];
  const handFamily: IAutoMovieHumanConicLoft.IFamily = createSyntheticConicFamily({
    name: "hand",
    centres: [
      [humerus.origin[0], humerus.origin[1], humerus.origin[2]],
      [forearm.origin[0], forearm.origin[1], forearm.origin[2]],
      [hand.origin[0], hand.origin[1], hand.origin[2]],
      handEnd,
    ],
    halves: [20, 15],
    up: [1, 0, 0],
    knots: [480, 540, 620],
    depthAt: (s: number): number =>
      s <= 490 ? fields.arm.wrist.depth : fields.extremities.hand.depth,
    breadthAt: (s: number): number =>
      s <= 490 ? fields.arm.wrist.breadth : fields.extremities.hand.breadth,
  });

  const footEnd: AutoMovieVector3Tuple = [
    foot.origin[0] + fields.lengths.footLength,
    foot.origin[1],
    foot.origin[2],
  ];
  const leg: IAutoMovieHumanConicLoft.IFamily = createSyntheticConicFamily({
    name: "leg",
    centres: [
      [femur.origin[0], femur.origin[1], femur.origin[2]],
      [tibia.origin[0], tibia.origin[1], tibia.origin[2]],
      [foot.origin[0], foot.origin[1], foot.origin[2]],
      footEnd,
    ],
    halves: [22, 18],
    up: [1, 0, 0],
    knots: [0, 120, 390, 520, 730, 840, 920],
    depthAt: (s: number): number =>
      s <= 120
        ? fields.roots.leg.depth
        : s <= 420
          ? fields.leg.knee.depth
          : s <= 620
            ? fields.leg.calf.depth
            : s <= 760
              ? fields.leg.ankle.depth
              : fields.extremities.foot.depth,
    breadthAt: (s: number): number =>
      s <= 120
        ? fields.roots.leg.breadth
        : s <= 420
          ? fields.leg.knee.breadth
          : s <= 620
            ? fields.leg.calf.breadth
            : s <= 760
              ? fields.leg.ankle.breadth
              : fields.extremities.foot.breadth,
  });

  const finger: IAutoMovieHumanConicLoft.IFamily = createSyntheticConicFamily({
    name: "finger.index",
    centres: [
      [handEnd[0], handEnd[1], handEnd[2]],
      [handEnd[0], handEnd[1] - 76, handEnd[2]],
    ],
    halves: [],
    up: [1, 0, 0],
    knots: [0, 38, 76],
    depthAt: (): number => fields.extremities.finger.depth,
    breadthAt: (): number => fields.extremities.finger.breadth,
  });

  const toe: IAutoMovieHumanConicLoft.IFamily = createSyntheticConicFamily({
    name: "toe.big",
    centres: [
      [footEnd[0], footEnd[1], footEnd[2]],
      [footEnd[0] + 45, footEnd[1], footEnd[2]],
    ],
    halves: [],
    up: [0, 1, 0],
    knots: [0, 22, 45],
    depthAt: (): number => fields.extremities.toe.depth,
    breadthAt: (): number => fields.extremities.toe.breadth,
  });

  // Unused non-Mode-A root families still satisfy the body shape contract.
  const dummy: IAutoMovieHumanConicLoft.IFamily = createSyntheticConicFamily({
    name: "dummy",
    centres: [
      [0, 0, 0],
      [0, 10, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    knots: [0, 10],
    depthAt: (): number => 20,
    breadthAt: (): number => 20,
  });

  return {
    frames,
    body: {
      trunk,
      arm,
      hand: handFamily,
      leg,
      ear: { ...dummy, name: "ear" },
      nose: { ...dummy, name: "nose" },
      breast: { ...dummy, name: "breast" },
    },
    digits: [
      { family: finger, limb: "arm", knuckle: true },
      { family: toe, limb: "leg", knuckle: true },
    ],
  };
}

/** Repose synthetic assembly families onto another field set's frames. */
function reposeSyntheticFamily(
  prior: IAutoMovieHumanConicLoft.IFamily,
  _frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  nextFields: IAutoMovieHumanF1NativeLaw.IFields,
): IAutoMovieHumanConicLoft.IFamily {
  const rebuilt = createSyntheticAssembly(nextFields);
  if (prior.name === "trunk") return rebuilt.body.trunk;
  if (prior.name === "arm") return rebuilt.body.arm;
  if (prior.name === "hand") return rebuilt.body.hand;
  if (prior.name === "leg") return rebuilt.body.leg;
  const digit = rebuilt.digits.find((d) => d.family.name === prior.name);
  if (digit !== undefined) return digit.family;
  return prior;
}

/**
 * Sample a real `AutoMovieCoreLoftViewFullSource` over given stations and
 * phases into a triangulated mesh strip, returning positions (m), normalized
 * `[0, 1]` coordinates, and per-vertex `(station, phase)` ground truth.
 */
function samplePartToMesh(params: {
  readonly part: IAutoMovieViewPart;
  readonly ownerIndex: number;
  readonly stations: readonly number[];
  readonly phases: readonly number[];
}): {
  readonly positions: number[];
  readonly coordinates: number[];
  readonly indices: number[];
  readonly samples: { readonly station: number; readonly phase: number }[];
} {
  const fullRes = AutoMovieCoreLoftViewFullSource.create(params.part);
  assert.equal(fullRes.success, true, `failed full source for ${params.part.name}`);
  const reader: IAutoMovieLoftViewFullSource.IReader = fullRes.value!;
  const sMin: number = Math.min(...params.stations);
  const sMax: number = Math.max(...params.stations);
  const span: number = sMax - sMin;
  const positions: number[] = [];
  const coordinates: number[] = [];
  const samples: { readonly station: number; readonly phase: number }[] = [];
  const rings: number = params.stations.length;
  const sides: number = params.phases.length;

  for (const station of params.stations) {
    const uNorm: number = span > 1e-9 ? (station - sMin) / span : 0;
    for (const phase of params.phases) {
      const ptRes = reader.point(station, phase);
      assert.equal(ptRes.success, true);
      const pt: AutoMovieVector3Tuple = ptRes.value!;
      positions.push(pt[0] / 1000, pt[1] / 1000, pt[2] / 1000);
      coordinates.push(params.ownerIndex, uNorm, phase);
      samples.push({ station, phase });
    }
  }
  const indices: number[] = [];
  for (let r: number = 0; r + 1 < rings; ++r) {
    for (let m: number = 0; m < sides; ++m) {
      const a: number = r * sides + m;
      const b: number = r * sides + ((m + 1) % sides);
      const c: number = a + sides;
      const d: number = b + sides;
      indices.push(a, c, b, b, c, d);
    }
  }
  return { positions, coordinates, indices, samples };
}

/** Measure depth (+u to -u) and breadth (+v to -v) calipers on a ring of points (mm). */
function measureRingCalipersMm(
  positionsMetres: ArrayLike<number>,
  vertexIndices: readonly number[],
  frame: IAutoMovieLoftSectionFrame,
): { readonly depth: number; readonly breadth: number } {
  let minU: number = Infinity;
  let maxU: number = -Infinity;
  let minV: number = Infinity;
  let maxV: number = -Infinity;
  const [ux, uy, uz] = frame.u;
  const [vx, vy, vz] = frame.v;
  for (const v of vertexIndices) {
    const dx: number = positionsMetres[3 * v]! * 1000 - frame.origin[0];
    const dy: number = positionsMetres[3 * v + 1]! * 1000 - frame.origin[1];
    const dz: number = positionsMetres[3 * v + 2]! * 1000 - frame.origin[2];
    const pu: number = dx * ux + dy * uy + dz * uz;
    const pv: number = dx * vx + dy * vy + dz * vz;
    if (pu < minU) minU = pu;
    if (pu > maxU) maxU = pu;
    if (pv < minV) minV = pv;
    if (pv > maxV) maxV = pv;
  }
  return { depth: maxU - minU, breadth: maxV - minV };
}

describe("prepareHumanNativeModeAAdapter (#5154)", () => {
  test("uses one alternate bind for a translated trunk and its calibrated wall", () => {
    const zero: ReturnType<typeof createSyntheticFields> = createSyntheticFields();
    const original: IHumanNativeModeAConfig["original"] = createSyntheticAssembly(zero);
    let binds: number = 0;
    const provider: AutoMovieHumanParametricShape.INativeShapeProvider = {
      calibration: SYNTHETIC_CALIBRATION,
      extractSkeleton(fields: typeof zero): AutoMovieHumanParametricShape.INativeSkeletonRest {
        ++binds;
        const frames: Map<string, IAutoMovieHumanSegmentFrame> = new Map(original.frames);
        const pelvis: IAutoMovieHumanSegmentFrame = original.frames.get("pelvis")!;
        frames.set("pelvis", {
          ...pelvis,
          origin: fields.lengths.shank === zero.lengths.shank
            ? pelvis.origin
            : [fields.lengths.shank - zero.lengths.shank, 0, 0],
        });
        return { frames, chain: [] };
      },
      reposeFamily(
        prior: IAutoMovieHumanConicLoft.IFamily,
        rest: AutoMovieHumanParametricShape.INativeSkeletonRest,
      ): IAutoMovieHumanConicLoft.IFamily {
        const dx: number = rest.frames.get("pelvis")!.origin[0];
        return {
          ...prior,
          centres: prior.centres.map(([x, y, z]): AutoMovieVector3Tuple =>
            [x! + dx, y!, z!]),
        };
      },
      trunkMap: (): typeof humanPathRunsIdentity => humanPathRunsIdentity,
      trunkPreimage: (_map: typeof humanPathRunsIdentity, distance: number): number => distance,
    };
    const adapter: AutoMovieHumanParametricShape.INativeModeAAdapter =
      AutoMovieHumanParametricShape.prepareNativeModeA({
        zero, original, servedOwners: ["trunk"], eyeParams: createSyntheticEyeParams(),
      }, provider);
    const edited: typeof zero = {
      ...zero,
      lengths: { ...zero.lengths, shank: zero.lengths.shank + 17 },
      wall: { ...zero.wall, hipSkin: { depth: 250, breadth: 320 } },
    };
    const before: AutoMovieVector3Tuple =
      adapter.adapt(zero).modeA.owners.get("trunk")!.axis.at(100).origin;
    const after: AutoMovieHumanParametricShape.INativeModeAAdaptResult = adapter.adapt(edited);
    assert.equal(after.edits.get("lengths.shank")?.type, "exact");
    assert.equal(after.edits.get("wall.hipSkin.depth")?.type, "approximated");
    assert.equal(after.edits.size, 2);
    assert.equal(adapter.coverage.get("breastProjection")?.type, "unsupported");
    const trunk: AutoMovieHumanParametricShape.IModeAOwnerUpdate = after.modeA.owners.get("trunk")!;
    // Roundoff in millimetres after translating both centres of the straight axis.
    assert.ok(Math.abs(trunk.axis.at(100).origin[0] - before[0] - 17) < 1e-10);
    assert.ok(Math.abs(trunk.scale(100)[0] - 1.25) < 1e-12);
    for (const depth of [220, 250, 220, 200]) {
      const next: typeof after = adapter.adapt({
        ...zero, wall: { ...zero.wall, hipSkin: { depth, breadth: 320 } },
      });
      assert.equal(next.identity, depth === 200);
      assert.equal(next.edits.size, depth === 200 ? 0 : 1);
    }
    assert.equal(binds, 2);
    const standalone: AutoMovieHumanParametricShape.INativeSkeletonRest =
      AutoMovieHumanParametricShape.extractSkeleton(edited, undefined, provider);
    assert.ok(Math.abs(standalone.frames.get("pelvis")!.origin[0] - 17) < 1e-12);
    const session: IHumanParametricShapeEvaluator = AutoMovieHumanParametricShape.prepare({
      master: { positions: [], normals: [], indices: [], coordinates: [], owners: [] },
      skeleton: {
        baseFrames: original.frames,
        jaw: {
          pivot: [0, 1, 0], incisor: [0.08, 1, 0], facialJaw: [0, 1, 0],
          headTurn: 0, reach: 0.08, flexionLimit: 35, channels: [],
        },
      },
    }, provider);
    session.evaluate({ nativeFields: edited });
    assert.equal(binds, 4);
    session.evaluate({ nativeFields: edited, skeletonFrames: original.frames });
    assert.equal(binds, 4);
    for (const nativeFields of [
      { ...zero, breastProjection: 45 },
      { ...zero, wall: { ...zero.wall, headSkin: { depth: 196, breadth: 156 } } },
    ])
      assert.throws(() => session.evaluate({ nativeFields }), /reference/);
  });

  test("matches real humanNativeSourceLawCreate surface and calipers within <= 1.5 mm across trunk, limbs, hand, and mirrored twins", async (): Promise<void> => {
    const zero: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const original = createSyntheticAssembly(zero);

    // Real analytic view parts for trunk, arm, arm.mirror, hand, leg, leg.mirror.
    const trunkPart: IAutoMovieViewPart = humanConicLoftSource(
      original.body.trunk,
    );
    const armPart: IAutoMovieViewPart = humanConicLoftSource(original.body.arm);
    const armMirrorPart: IAutoMovieViewPart = humanConicLoftPartReflect(
      armPart,
      "arm.mirror",
    );
    const handPart: IAutoMovieViewPart = humanConicLoftSource(
      original.body.hand,
    );
    const legPart: IAutoMovieViewPart = humanConicLoftSource(original.body.leg);
    const legMirrorPart: IAutoMovieViewPart = humanConicLoftPartReflect(
      legPart,
      "leg.mirror",
    );

    const phases: number[] = Array.from(
      { length: 16 },
      (_: unknown, k: number): number => (TURN * k) / 16,
    );
    // Trimmed station subsets (strictly inside analytic family knot spans,
    // verifying observed station domain recovery as well).
    const trunkStations: number[] = [100, 260, 420, 480, 680, 800];
    const armStations: number[] = [60, 140, 280, 360, 460];
    const handStations: number[] = [490, 540, 600];
    const legStations: number[] = [140, 390, 520, 730, 840];

    const ownerOrder: readonly string[] = [
      "trunk",
      "arm",
      "arm.mirror",
      "hand",
      "leg",
      "leg.mirror",
      "hand.mirror",
    ];
    const sampledParts = [
      samplePartToMesh({ part: trunkPart, ownerIndex: 0, stations: trunkStations, phases }),
      samplePartToMesh({ part: armPart, ownerIndex: 1, stations: armStations, phases }),
      samplePartToMesh({ part: armMirrorPart, ownerIndex: 2, stations: armStations, phases }),
      samplePartToMesh({ part: handPart, ownerIndex: 3, stations: handStations, phases }),
      samplePartToMesh({ part: legPart, ownerIndex: 4, stations: legStations, phases }),
      samplePartToMesh({ part: legMirrorPart, ownerIndex: 5, stations: legStations, phases }),
      samplePartToMesh({
        part: humanConicLoftPartReflect(handPart, "hand.mirror"),
        ownerIndex: 6, stations: handStations, phases,
      }),
    ];

    const allPositions: number[] = [];
    const allCoordinates: number[] = [];
    const allIndices: number[] = [];
    const ownerVertexStart: number[] = [];
    let vertexOffset: number = 0;
    for (const partMesh of sampledParts) {
      ownerVertexStart.push(vertexOffset);
      allPositions.push(...partMesh.positions);
      allCoordinates.push(...partMesh.coordinates);
      for (const idx of partMesh.indices) allIndices.push(idx + vertexOffset);
      vertexOffset += partMesh.positions.length / 3;
    }

    // A seven-cell opening along a trunk ring has sixteen boundary edges,
    // one for each limb meridian. Replace the cells in descending index order.
    const sides: number = phases.length;
    function stitch(rim: number[], start: number): void {
      for (let i: number = 0; i < sides; ++i) {
        const j: number = (i + 1) % sides;
        allIndices.push(rim[i]!, start + i, rim[j]!, rim[j]!, start + i, start + j);
      }
    }
    for (const [ring, phase, limb] of [[3, 8, 2], [3, 0, 1], [1, 8, 5], [1, 0, 4]] as const) {
      const first: number = ring * sides + phase;
      allIndices.splice(6 * first, 7 * 6);
      const edge: number[] = Array.from({ length: 8 }, (_, i: number): number => first + i);
      stitch([...edge, ...edge.map((v: number): number => v + sides).reverse()], ownerVertexStart[limb]!);
    }
    for (const [arm, hand] of [[1, 3], [2, 6]] as const) {
      const wrist: number = ownerVertexStart[arm]! + (armStations.length - 1) * sides;
      stitch(phases.map((_, i: number): number => wrist + i), ownerVertexStart[hand]!);
    }
    const masterPositions: Float64Array = Float64Array.from(allPositions);
    const masterIndices: Uint32Array = Uint32Array.from(allIndices);
    const masterNormals: Float64Array = new Float64Array(masterPositions.length);
    computeHumanAreaWeightedNormals(masterPositions, masterIndices, masterNormals);

    // Master does NOT supply explicit stationDomains — adapter searchDomain
    // must recover exact trimmed observed domains automatically.
    let topologyReads: number = 0;
    const master: AutoMovieHumanParametricShape.IInput["master"] = {
      positions: masterPositions,
      normals: masterNormals,
      get indices(): Uint32Array {
        ++topologyReads;
        return masterIndices;
      },
      coordinates: Float64Array.from(allCoordinates),
      owners: ownerOrder,
      targets: [{
        name: "wall",
        indices: [33],
        positions: [0.002, 0.004, 0.003],
        normals: [0.01, -0.02, 0.03],
      }],
    };

    let bindings: number = 0;
    let placements: number = 0;
    const nativeConfig: IHumanNativeModeAConfig = {
      original,
      zero,
      servedOwners: ownerOrder,
      calibration: SYNTHETIC_CALIBRATION,
      eyeParams: createSyntheticEyeParams(),
      extractSkeleton(fields: typeof zero): AutoMovieHumanParametricShape.INativeSkeletonRest {
        ++bindings;
        return extractHumanNativeSkeleton(fields);
      },
      reposeFamily(...args: Parameters<typeof reposeSyntheticFamily>): IAutoMovieHumanConicLoft.IFamily {
        ++placements;
        return reposeSyntheticFamily(...args);
      },
    };

    const baseHead: IAutoMovieHumanSegmentFrame = original.frames.get("head")!;
    const syntheticJaw: IHumanJawRig = {
      pivot: [baseHead.origin[0] / 1000 + 0.01, baseHead.origin[1] / 1000 - 0.03, 0],
      incisor: [baseHead.origin[0] / 1000 + 0.08, baseHead.origin[1] / 1000 - 0.07, 0],
      facialJaw: [baseHead.origin[0] / 1000 + 0.02, baseHead.origin[1] / 1000 - 0.04, 0],
      headTurn: 0,
      reach: 0.08,
      flexionLimit: 35,
      channels: [],
    };

    const session: IHumanParametricShapeEvaluator =
      AutoMovieHumanParametricShape.prepare({
        master,
        native: nativeConfig,
        skeleton: {
          baseFrames: original.frames,
          jaw: syntheticJaw,
        },
      });

    // 1. Neutral identity: passing zero nativeFields or the unchanged
    // baseFrames reference reproduces neutral bit-identically and reuses
    // cached neutral skeleton transforms.
    const neutralFrame: IHumanParametricShapeFrame = session.evaluate({
      nativeFields: zero,
    });
    assert.equal(neutralFrame.identity, true);
    const neutralMorph: typeof neutralFrame.morphDeltas = structuredClone(neutralFrame.morphDeltas);
    for (let i: number = 0; i < masterPositions.length; ++i) {
      assert.equal(Object.is(neutralFrame.positions[i], masterPositions[i]), true);
      assert.equal(Object.is(neutralFrame.normals[i], masterNormals[i]), true);
    }
    const sameSkeletonFrame: IHumanParametricShapeFrame = session.evaluate({
      skeletonFrames: original.frames,
    });
    assert.equal(sameSkeletonFrame.identity, true);
    assert.strictEqual(
      sameSkeletonFrame.restTransforms,
      neutralFrame.restTransforms,
    );
    assert.strictEqual(sameSkeletonFrame.restFrames, neutralFrame.restFrames);

    // Explicit geometry and skeleton already supply both outputs.
    const overridden: IHumanParametricShapeFrame = session.evaluate({
      modeA: session.nativeAdapter!.adapt(zero).modeA,
      skeletonFrames: original.frames,
      get nativeFields(): typeof zero {
        throw new Error("unexpected native field demand");
      },
    });
    assert.equal(overridden.identity, true);

    // 2. Extreme anisotropic stature + girth + cranial wall edit.
    const editedFields: IAutoMovieHumanF1NativeLaw.IFields = {
      ...zero,
      hipJointCentreBreadth: 196,
      wall: {
        hipSkin: { depth: 224, breadth: 352 },
        omphalionWall: { depth: 204, breadth: 292 },
        underbustWall: { depth: 208, breadth: 298 },
        bustWall: { depth: 232, breadth: 312 },
        neckSkin: { depth: 108, breadth: 112 },
        headSkin: { depth: 196, breadth: 156 },
      },
      roots: {
        ...zero.roots,
        arm: { depth: 106, breadth: 98 },
        leg: { depth: 166, breadth: 170 },
      },
      arm: {
        upperArm: { depth: 94, breadth: 88 },
        elbow: { depth: 72, breadth: 74 },
        forearm: { depth: 78, breadth: 79 },
        wrist: { depth: 46, breadth: 59 },
      },
      leg: {
        knee: { depth: 114, breadth: 110 },
        calf: { depth: 120, breadth: 116 },
        ankle: { depth: 80, breadth: 70 },
      },
      extremities: {
        ...zero.extremities,
        hand: { depth: 31, breadth: 84 },
        foot: { depth: 76, breadth: 100 },
      },
      lengths: {
        ...zero.lengths,
        pelvisToThorax: 458,
        thoraxToHead: 222,
        headHeight: 236,
        upperArm: 298,
        forearm: 256,
        thigh: 428,
        shank: 404,
      },
    };

    const editedFrame: IHumanParametricShapeFrame = session.evaluate({
      nativeFields: editedFields,
    });
    assert.equal(editedFrame.identity, false);

    // 3. Build independent real `humanNativeSourceLawCreate` oracle surfaces
    //    and compare BOTH pointwise surface error and anatomical calipers.
    const adapted = session.nativeAdapter!.adapt(editedFields);
    const armUpdate = adapted.modeA.owners.get("arm")!;
    const legUpdate = adapted.modeA.owners.get("leg")!;

    // Compare against the shoulder-pinned trunk profile used by buildHumanF1Native.
    const trunkAxisRef: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(
      original.body.trunk,
    );
    const trunkF0: IAutoMovieLoftSectionFrame = trunkAxisRef.at(0);
    const [fux, fuy, fuz] = trunkF0.u;
    const [fvx, fvy, fvz] = trunkF0.v;
    const tx: number = fvy * fuz - fvz * fuy;
    const ty: number = fvz * fux - fvx * fuz;
    const tz: number = fvx * fuy - fvy * fux;
    const tLen: number = Math.hypot(tx, ty, tz);
    const humOrig: AutoMovieVector3Tuple = original.frames.get("humerus")!.origin;
    const shoulderStation: number =
      ((humOrig[0] - trunkF0.origin[0]) * tx +
        (humOrig[1] - trunkF0.origin[1]) * ty +
        (humOrig[2] - trunkF0.origin[2]) * tz) /
      tLen;
    const shoulderRatio: number =
      adapted.frames.get("humerus")!.origin[2] /
      original.frames.get("humerus")!.origin[2];
    const oracleWallScale = buildHumanWallScaleProfile(
      SYNTHETIC_CALIBRATION.wall!.map(([k, s]): [number, AutoMovieVector2Tuple] => [
        s,
        humanF1NativeCalibrationRatio(editedFields.wall[k], zero.wall[k]),
      ]),
      shoulderStation,
      shoulderRatio,
    );
    const oraclePinnedTrunkPart: IAutoMovieViewPart = humanNativeSourceLawCreate(
      trunkPart,
      humanF1NativePathTrunk(
        reposeSyntheticFamily(original.body.trunk, adapted.frames, editedFields),
        adapted.frames,
      ),
      humanNativeScaleProfileOf(oracleWallScale)!,
      [],
    );
    const oracleArmPart: IAutoMovieViewPart = humanNativeSourceLawCreate(
      armPart,
      armUpdate.axis,
      humanNativeScaleProfileHandoff(
        humanNativeScaleProfileConstant(
          humanF1NativeCalibrationRatio(editedFields.roots.arm, zero.roots.arm),
        ),
        humanNativeScaleProfileCreate(
          SYNTHETIC_CALIBRATION.arm!.map(([k, s]): [number, AutoMovieVector2Tuple] => [
            k === "wrist" ? SYNTHETIC_CALIBRATION.armEndMm! : s,
            humanF1NativeCalibrationRatio(editedFields.arm[k], zero.arm[k]),
          ]),
        ),
        original.body.arm.knots[1]! + 12,
        original.body.arm.knots[1]! +
          12 +
          Math.sqrt(editedFields.roots.arm.depth * editedFields.roots.arm.breadth) /
            2,
      ),
      [],
    );
    const oracleHandPart: IAutoMovieViewPart = humanNativeSourceLawCreate(
      handPart,
      humanF1NativePathCreate(
        original.body.hand,
        reposeSyntheticFamily(original.body.hand, adapted.frames, editedFields),
      ),
      humanNativeScaleProfileCreate([
        [480, humanF1NativeCalibrationRatio(editedFields.arm.wrist, zero.arm.wrist)],
        [
          540,
          humanF1NativeCalibrationRatio(
            editedFields.extremities.hand,
            zero.extremities.hand,
          ),
        ],
      ]),
      [],
    );
    const oracleLegPart: IAutoMovieViewPart = humanNativeSourceLawCreate(
      legPart,
      legUpdate.axis,
      humanNativeScaleProfileHandoff(
        humanNativeScaleProfileConstant(
          humanF1NativeCalibrationRatio(editedFields.roots.leg, zero.roots.leg),
        ),
        humanNativeScaleProfileCreate([
          ...SYNTHETIC_CALIBRATION.leg!.map(([k, s]): [number, AutoMovieVector2Tuple] => [
            s,
            humanF1NativeCalibrationRatio(editedFields.leg[k], zero.leg[k]),
          ]),
          [
            840,
            humanF1NativeCalibrationRatio(
              editedFields.extremities.foot,
              zero.extremities.foot,
            ),
          ],
        ]),
        original.body.leg.knots[0]! + 10,
        original.body.leg.knots[0]! +
          10 +
          Math.sqrt(editedFields.roots.leg.depth * editedFields.roots.leg.breadth) /
            2,
      ),
      [],
    );

    // Verify pointwise parity against real AutoMovieCoreLoftViewFullSource
    // AND verify caliper comparison <= 1.5 mm at every anatomical site!
    const caliperErrorsMm: number[] = [];
    const ownerChecks: readonly {
      readonly ownerIdx: number;
      readonly stations: readonly number[];
      readonly oraclePart: IAutoMovieViewPart;
    }[] = [
      { ownerIdx: 0, stations: trunkStations, oraclePart: oraclePinnedTrunkPart },
      { ownerIdx: 1, stations: armStations, oraclePart: oracleArmPart },
      { ownerIdx: 3, stations: handStations, oraclePart: oracleHandPart },
      { ownerIdx: 4, stations: legStations, oraclePart: oracleLegPart },
    ];

    for (const check of ownerChecks) {
      const fullRes = AutoMovieCoreLoftViewFullSource.create(check.oraclePart);
      assert.equal(fullRes.success, true);
      const reader: IAutoMovieLoftViewFullSource.IReader = fullRes.value!;
      const startV: number = ownerVertexStart[check.ownerIdx]!;
      const samples = sampledParts[check.ownerIdx]!.samples;
      const sides: number = phases.length;

      for (let sIdx: number = 0; sIdx < check.stations.length; ++sIdx) {
        const station: number = check.stations[sIdx]!;
        const [a, b]: AutoMovieVector2Tuple =
          adapted.modeA.owners.get(check.oraclePart.name)!.scale(station);
        const ringVertices: number[] = [];
        for (let m: number = 0; m < sides; ++m) {
          const localIdx: number = sIdx * sides + m;
          const v: number = startV + localIdx;
          ringVertices.push(v);
          const phase: number = samples[localIdx]!.phase;
          // The reader takes a polar ray. Follow the original material point
          // as directional scaling changes the direction of that ray.
          const ray: number = Math.atan2(b * Math.sin(phase), a * Math.cos(phase));
          const truthRes = reader.point(station, ray < 0 ? ray + TURN : ray);
          assert.equal(truthRes.success, true);
          const truthMm: AutoMovieVector3Tuple = truthRes.value!;
          const ptErrMm: number = Math.hypot(
            editedFrame.positions[3 * v]! * 1000 - truthMm[0],
            editedFrame.positions[3 * v + 1]! * 1000 - truthMm[1],
            editedFrame.positions[3 * v + 2]! * 1000 - truthMm[2],
          );
          assert.ok(
            ptErrMm < 0.05,
            `${check.oraclePart.name}@${station}mm phase ${phase} diverged by ${ptErrMm} mm`,
          );
        }
        const oracleCalipers = humanNativeCalipersRead(check.oraclePart, station);
        const modeACalipers = measureRingCalipersMm(
          editedFrame.positions,
          ringVertices,
          check.oraclePart.axis.at(station),
        );
        caliperErrorsMm.push(
          Math.abs(modeACalipers.depth - oracleCalipers.depth),
          Math.abs(modeACalipers.breadth - oracleCalipers.breadth),
        );
      }
    }

    caliperErrorsMm.sort((a: number, b: number): number => a - b);
    const medianCaliperErrMm: number =
      caliperErrorsMm[caliperErrorsMm.length >> 1]!;
    const maxCaliperErrMm: number =
      caliperErrorsMm[caliperErrorsMm.length - 1]!;
    assert.ok(
      medianCaliperErrMm <= 1.5,
      `median caliper error ${medianCaliperErrMm} mm exceeded 1.5 mm gate`,
    );
    assert.ok(
      maxCaliperErrMm <= 1.5,
      `max caliper error ${maxCaliperErrMm} mm exceeded 1.5 mm gate`,
    );

    // 4. Verify exact bilateral mirror symmetry (`z -> -z`) on arm/arm.mirror and leg/leg.mirror.
    for (const [primaryIdx, mirrorIdx] of [
      [1, 2],
      [4, 5],
      [3, 6],
    ] as const) {
      const pStart: number = ownerVertexStart[primaryIdx]!;
      const mStart: number = ownerVertexStart[mirrorIdx]!;
      const count: number = sampledParts[primaryIdx]!.samples.length;
      for (let k: number = 0; k < count; ++k) {
        const pv: number = pStart + k;
        const mv: number = mStart + k;
        // Phase `phi` on primary corresponds to reflected phase `(2*pi - phi) mod 2*pi`
        // on the reflected part; check symmetric axis reflection on the 0 and pi meridians
        // (m = 0 and m = sides/2) where phase is self-symmetric.
        const m: number = k % phases.length;
        if (m !== 0 && m !== phases.length / 2) continue;
        assert.ok(
          Math.abs(editedFrame.positions[3 * pv]! - editedFrame.positions[3 * mv]!) <
            1e-6,
        );
        assert.ok(
          Math.abs(
            editedFrame.positions[3 * pv + 1]! - editedFrame.positions[3 * mv + 1]!,
          ) < 1e-6,
        );
        assert.ok(
          Math.abs(
            editedFrame.positions[3 * pv + 2]! + editedFrame.positions[3 * mv + 2]!,
          ) < 1e-6,
        );
      }
    }

    // 5. Verify continuous slider drag reuses exact session buffers (zero allocs).
    const posBufRef: Float64Array = editedFrame.positions;
    const normBufRef: Float64Array = editedFrame.normals;
    const beforeDrag: number[] = [topologyReads, bindings, placements];
    assert.ok(beforeDrag.every((count: number): boolean => count > 0));
    const saved: IHumanParametricShapeFrame = structuredClone(editedFrame);
    assert.notDeepEqual(saved.morphDeltas, neutralMorph);
    assert.notDeepEqual(saved.restTransforms, neutralFrame.restTransforms);
    assert.notDeepEqual(saved.restFrames, neutralFrame.restFrames);
    const probe: AutoMovieVector3Tuple = [
      posBufRef[99]!, posBufRef[100]!, posBufRef[101]!,
    ];
    function contact(positions: Float64Array): IAutoMovieSignedMeshQueryHit {
      return AutoMovieCoreGeometry.createSignedMeshQuery({
        positions: Array.from(positions), indices: allIndices,
        normals: null, skin: null, uvs: null,
      }, { boundary: "open" })(probe);
    }
    const witness: IAutoMovieSignedMeshQueryHit = contact(posBufRef);
    assert.ok(witness.distance <= 1e-12);
    assert.ok(contact(masterPositions).distance > 1e-6);
    assert.throws(() => session.evaluate({
      nativeFields: { ...editedFields, wall: zero.wall, breastProjection: 45 },
    }), /breastProjection/);
    assert.deepEqual(editedFrame, saved);
    assert.deepEqual(contact(posBufRef), witness);
    assert.throws(() => session.evaluate({
      nativeFields: { ...zero, wall: editedFields.wall },
      onDiagnostics(): never { throw new Error("refused after transport"); },
    }), /refused after transport/);
    assert.deepEqual(editedFrame, saved);
    assert.deepEqual(contact(posBufRef), witness);
    assert.equal(editedFrame.nativeEdits?.get("wall.headSkin.depth")?.type, "approximated");
    const profiler: Session = new Session();
    profiler.connect();
    async function coldCalls(): Promise<number[]> {
      const { result } = await profiler.post("Profiler.takePreciseCoverage");
      let realizations: number = 0;
      let transfers: number = 0;
      for (const script of result)
        for (const fn of script.functions) {
          if (fn.functionName === "realizeConstruction")
            realizations += fn.ranges[0]!.count;
          if (fn.functionName === "transferHumanBodyWeights")
            transfers += fn.ranges[0]!.count;
        }
      return [realizations, transfers];
    }
    try {
      await profiler.post("Profiler.enable");
      await profiler.post("Profiler.startPreciseCoverage", { callCount: true });
      // Prove the counters can see both cold entry points in this test runtime.
      const part: IAutoMovieViewPart = makeCylinderPart(
        "trunk", [0, 950, 0], [0, 1040, 0], [1, 0, 0], 25, [0, 40, 90],
      );
      AutoMovieCoreConstruction.realize({
        name: "shell", root: { type: "source", name: part.name, source: "shell" },
      }, { sources: new Map([["shell", part]]), chord: 0.001 });
      transferHumanBodyWeights({
        positions: [0, 0, 0], weights: [1, 0, 0, 0], indices: [], normals: [],
        coincident: Int32Array.of(0), jointPositions: new Map(), palette: ["head"],
        paletteIndex: new Map([["head", 0]]), boneIndices: [0, 0, 0, 0],
      });
      assert.deepEqual(await coldCalls(), [1, 1]);
      for (let step: number = 1; step <= 20; ++step) {
        const f: IHumanParametricShapeFrame = session.evaluate({
          nativeFields: {
            ...zero,
            wall: {
              ...zero.wall,
              bustWall: { depth: 210 + step, breadth: 280 + step },
            },
          },
        });
        assert.strictEqual(f.positions, posBufRef);
        assert.strictEqual(f.normals, normBufRef);
        assert.equal(f.identity, false);
        assert.deepEqual(Array.from(f.nativeEdits!.keys()), [
          "wall.bustWall.depth", "wall.bustWall.breadth",
        ]);
      }
      const reverted: IHumanParametricShapeFrame = session.evaluate({ nativeFields: zero });
      assert.deepEqual(await coldCalls(), [0, 0]);
      assert.deepEqual([topologyReads, bindings, placements], beforeDrag);
      assert.equal(reverted.nativeEdits?.size, 0);
      assert.strictEqual(reverted.restFrames, neutralFrame.restFrames);
      assert.strictEqual(reverted.restTransforms, neutralFrame.restTransforms);
      assert.deepEqual(reverted.positions, Float64Array.from(masterPositions));
      assert.deepEqual(reverted.normals, Float64Array.from(masterNormals));
      assert.deepEqual(reverted.morphDeltas, neutralMorph);
    } finally {
      profiler.disconnect();
    }
  });

  test("refuses cold-only controls rather than returning a neutral preview", () => {
    const zero: ReturnType<typeof createSyntheticFields> = createSyntheticFields();
    const adapter: ReturnType<typeof prepareHumanNativeModeAAdapter> =
      prepareHumanNativeModeAAdapter({
        original: createSyntheticAssembly(zero),
        zero,
        servedOwners: ["trunk"],
        calibration: SYNTHETIC_CALIBRATION,
        eyeParams: createSyntheticEyeParams(),
        reposeFamily: reposeSyntheticFamily,
      });
    for (const key of ["breast", "nose"] as const) {
      const roots: typeof zero.roots = {
        ...zero.roots,
        [key]: { ...zero.roots[key], depth: zero.roots[key].depth + 1 },
      };
      assert.throws(() => adapter.adapt({ ...zero, roots }), /full construction/);
    }
    assert.throws(
      () => adapter.adapt({ ...zero, breastProjection: zero.breastProjection + 1 }),
      /full construction/,
    );
    assert.equal(adapter.adapt(zero).identity, true);
  });

  test("rejects a missing surface even in a mixed edit or an empty session", () => {
    const zero: ReturnType<typeof createSyntheticFields> = createSyntheticFields();
    const native: IHumanNativeModeAConfig = {
      original: createSyntheticAssembly(zero),
      zero,
      servedOwners: ["arm"],
      calibration: SYNTHETIC_CALIBRATION,
      eyeParams: createSyntheticEyeParams(),
      reposeFamily: reposeSyntheticFamily,
    };
    const head: typeof zero = {
      ...zero,
      wall: { ...zero.wall, headSkin: { depth: 196, breadth: 156 } },
    };
    const adapter: ReturnType<typeof prepareHumanNativeModeAAdapter> =
      prepareHumanNativeModeAAdapter(native);
    assert.throws(() => adapter.adapt({
      ...head, arm: { ...zero.arm, elbow: { depth: 72, breadth: 74 } },
    }), /wall.headSkin.*full construction/);
    const session: IHumanParametricShapeEvaluator = AutoMovieHumanParametricShape.prepare({
      master: { positions: [], normals: [], indices: [], coordinates: [], owners: [] },
      native: { ...native, servedOwners: [] },
    });
    assert.throws(() => session.evaluate({ nativeFields: head }), /wall.headSkin/);
    assert.throws(() => session.evaluate({
      nativeFields: { ...zero, breastProjection: 42 },
    }), /breastProjection/);
    assert.equal(session.evaluate({ nativeFields: zero }).identity, true);
  });

  test("refuses infinite calipers before any edited skeleton extraction", () => {
    const zero: ReturnType<typeof createSyntheticFields> = createSyntheticFields();
    let extracts: number = 0;
    const config: IHumanNativeModeAConfig = {
      original: createSyntheticAssembly(zero),
      zero,
      servedOwners: ["trunk"],
      calibration: SYNTHETIC_CALIBRATION,
      eyeParams: createSyntheticEyeParams(),
      extractSkeleton: (fields: typeof zero): ReturnType<typeof extractHumanNativeSkeleton> => {
        ++extracts;
        return extractHumanNativeSkeleton(fields);
      },
      reposeFamily: reposeSyntheticFamily,
    };
    const adapter: ReturnType<typeof prepareHumanNativeModeAAdapter> =
      prepareHumanNativeModeAAdapter(config);
    const invalid: typeof zero = {
      ...zero,
      arm: { ...zero.arm, wrist: { depth: Infinity, breadth: 48 } },
    };
    assert.throws(() => adapter.adapt(invalid), /arm.wrist/);
    assert.throws(
      () => prepareHumanNativeModeAAdapter({ ...config, zero: invalid }),
      /arm.wrist/,
    );
    assert.equal(extracts, 1);
  });

  test("refuses non-positive native calipers cleanly", () => {
    const zero: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const original = createSyntheticAssembly(zero);
    const adapter = prepareHumanNativeModeAAdapter({
      original,
      zero,
      servedOwners: ["trunk"],
      calibration: SYNTHETIC_CALIBRATION,
      eyeParams: createSyntheticEyeParams(),
      reposeFamily: reposeSyntheticFamily,
    });
    assert.throws(() =>
      adapter.adapt({
        ...zero,
        wall: { ...zero.wall, bustWall: { depth: 0, breadth: 280 } },
      }),
    );
    assert.throws(() =>
      adapter.adapt({
        ...zero,
        breastProjection: -5,
      }),
    );
    assert.throws(() =>
      adapter.adapt({
        ...zero,
        hipJointCentreBreadth: 0,
      }),
    );
    // Standalone Mode-A check with reflectHumanViewAxis involution.
    const armAxis: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(
      original.body.arm,
    );
    const doubleReflected: IAutoMovieViewAxis.IAxis = reflectHumanViewAxis(
      reflectHumanViewAxis(armAxis),
    );
    const f1: IAutoMovieLoftSectionFrame = armAxis.at(140);
    const f2: IAutoMovieLoftSectionFrame = doubleReflected.at(140);
    assert.ok(
      Math.hypot(
        f1.origin[0] - f2.origin[0],
        f1.origin[1] - f2.origin[1],
        f1.origin[2] - f2.origin[2],
      ) < 1e-12,
    );
    // Confirm adapter ownerSpecs can be passed directly into prepareHumanModeAEvaluator.
    assert.equal(adapter.ownerSpecs.has("trunk"), true);
    assert.equal(typeof prepareHumanModeAEvaluator, "function");
  });

  test("registered foot edits transport both toe axes using the native ankle span", () => {
    const zero: ReturnType<typeof createSyntheticFields> = createSyntheticFields();
    const adapter: AutoMovieHumanParametricShape.INativeModeAAdapter =
      AutoMovieHumanParametricShape.prepareNativeModeA({
        original: createSyntheticAssembly(zero),
        zero,
        servedOwners: ["toe.big", "toe.big.mirror"],
        calibration: SYNTHETIC_CALIBRATION,
        eyeParams: createSyntheticEyeParams(),
        reposeFamily: reposeSyntheticFamily,
      });
    const measurements: (length: number) => Parameters<typeof AutoMovieHumanParametricShape.editExtremities>[1] = (footLength: number): Parameters<
      typeof AutoMovieHumanParametricShape.editExtremities
    >[1] => ({
      feet: {
        left: { footLength, footBreadth: 90, ankleHeight: 70 },
        right: { footLength, footBreadth: 90, ankleHeight: 70 },
      },
    });
    const edited: typeof zero = AutoMovieHumanParametricShape.editExtremities(
      zero,
      measurements(250),
      measurements(300),
    );
    const before: AutoMovieHumanParametricShape.INativeModeAAdaptResult = adapter.adapt(zero);
    const after: typeof before = adapter.adapt(edited);
    // 20% of the 245 mm ankle run is 49 mm. Subtracting translated world
    // coordinates incurs roundoff at metre scale, bounded here in mm.
    for (const name of ["toe.big", "toe.big.mirror"]) {
      const start: AutoMovieVector3Tuple = before.modeA.owners.get(name)!.axis.at(0).origin;
      const moved: AutoMovieVector3Tuple = after.modeA.owners.get(name)!.axis.at(0).origin;
      assert.ok(Math.abs(moved[0] - start[0] - 49) <= 1e-12);
      assert.ok(Math.abs(moved[1] - start[1]) <= 1e-12);
      assert.ok(Math.abs(moved[2] - start[2]) <= 1e-12);
    }
    assert.strictEqual(edited.extremities, zero.extremities);
    assert.strictEqual(edited.lengths.phalanges, zero.lengths.phalanges);
    assert.strictEqual(AutoMovieHumanParametricShape.editExtremities(
      zero,
      measurements(250),
      measurements(250),
    ), zero);
    assert.strictEqual(adapter.adapt(zero), before);
  });

  test("adapts finger and toe digits with foot-sole carry stretch and preserves neutral identity", () => {
    const zero: IAutoMovieHumanF1NativeLaw.IFields = createSyntheticFields();
    const original = createSyntheticAssembly(zero);
    const adapter = prepareHumanNativeModeAAdapter({
      original,
      zero,
      servedOwners: ["finger.index", "finger.index.mirror", "toe.big", "toe.big.mirror"],
      calibration: SYNTHETIC_CALIBRATION,
      eyeParams: createSyntheticEyeParams(),
      reposeFamily: reposeSyntheticFamily,
    });
    const neutral = adapter.adapt(zero);
    assert.equal(neutral.identity, true);
    assert.equal(neutral.skeletonIdentity, true);

    const wideFoot: IAutoMovieHumanF1NativeLaw.IFields = {
      ...zero,
      extremities: {
        ...zero.extremities,
        finger: { depth: 18, breadth: 20 },
        toe: { depth: 20, breadth: 22 },
      },
      lengths: {
        ...zero.lengths,
        footLength: 270,
        footBreadth: 106,
      },
    };
    const adapted = adapter.adapt(wideFoot);
    assert.equal(adapted.identity, false);
    const fingerScale: AutoMovieVector2Tuple = adapted.modeA.owners
      .get("finger.index")!
      .scale(38);
    assert.ok(Math.abs(fingerScale[0] - 18 / 16) < 1e-12);
    assert.ok(Math.abs(fingerScale[1] - 20 / 16) < 1e-12);
    const toeScale: AutoMovieVector2Tuple = adapted.modeA.owners
      .get("toe.big")!
      .scale(22);
    // Toe breadth carries the footBreadth stretch (106/92) atop the toe caliper ratio (22/20).
    assert.ok(toeScale[1] > (22 / 20) * 1.05);
    assert.ok(toeScale[0] >= 20 / 18 - 1e-9);
  });
});

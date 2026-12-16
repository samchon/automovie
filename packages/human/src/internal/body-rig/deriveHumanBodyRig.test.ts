import { AutoMovieCoreKinematics, AutoMovieCoreSkinning } from "@automovie/core";
import type {
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieMeshSkin,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { test } from "vitest";

import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import { deriveHumanJawRig } from "../skin-rig/deriveHumanJawRig";
import { deriveHumanSkinSkeleton } from "../skin-rig/deriveHumanSkinSkeleton";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { HUMAN_BODY_WEIGHTS_METAHUMAN } from "./HUMAN_BODY_WEIGHTS_METAHUMAN";
import type { IHumanBodyHelperLaw } from "./IHumanBodyHelperLaw";
import type { IHumanBodyRig } from "./IHumanBodyRig";
import type { IHumanBodySegment } from "./IHumanBodySegment";
import { deriveHumanBodyRig } from "./deriveHumanBodyRig";
import { deriveHumanBodyStrain } from "./deriveHumanBodyStrain";
import { isInsideHumanSkin } from "./isInsideHumanSkin";
import { shareHumanBodySkinWeights } from "./shareHumanBodySkinWeights";

const INDICES: number[] = [
  0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4,
  2, 3, 7, 2, 7, 6, 1, 2, 6, 1, 6, 5, 3, 0, 4, 3, 4, 7,
];

function box(x: number, y: number, z: number): number[] {
  return [-x, -y, -z, x, -y, -z, x, y, -z, -x, y, -z, -x, -y, z, x, -y, z, x, y, z, -x, y, z];
}

interface IBody {
  rig: IHumanDerivedSkinRig;
  body: IHumanBodyRig;
  restBones: IAutoMovieResolvedBone[];
}

/** A helper's rest offset turned from its parent bone's frame into the figure's. */
function restOffset(
  restBones: IAutoMovieResolvedBone[],
  helper: IAutoMovieHelperBone,
): Vector3 {
  const parent: IAutoMovieResolvedBone = restBones.find(
    (bone: IAutoMovieResolvedBone): boolean => bone.bone === helper.parent,
  )!;
  const { x, y, z, w }: IAutoMovieQuaternion = parent.worldRotation;
  const { x: tx, y: ty, z: tz }: IAutoMovieVector3 = helper.rest.translation;
  return new Vector3(tx, ty, tz).applyQuaternion(new Quaternion(x, y, z, w));
}

function build(
  scale: number,
  width: number = 0.5,
  law?: IHumanBodyHelperLaw,
  height: number = 2,
): IBody {
  // Scale the prepared skeleton itself. Reconstructing one from scaled input
  // frames would keep the skeleton's fixed 15 mm clavicle rise at both sizes.
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = createHumanSkinTubeFrames();
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(
    frames,
    deriveHumanJawRig(frames.get("eye")!.origin, createHumanSkinTubeFace().mouth),
  );
  for (const bone of rig.skeleton.bones)
    for (const axis of ["x", "y", "z"] as const)
      bone.rest.translation[axis] *= scale;
  const restBones: IAutoMovieResolvedBone[] = AutoMovieCoreKinematics.prepareResolvePose(
    rig.skeleton, rig.jointAxes, rig.restFrames,
  )({ skeleton: rig.skeleton.id, root: null, joints: [] });
  return {
    rig,
    restBones,
    body: deriveHumanBodyRig({
      bones: rig.skeleton.bones,
      restBones,
      restFrames: rig.restFrames,
      jointAxes: rig.jointAxes,
      positions: box(width * scale, height * scale, scale),
      indices: INDICES,
      ...(law === undefined ? {} : { helpers: [law], drivers: [], weights: [] }),
    }),
  };
}

test("a collapsed elbow cannot publish a nonfinite helper frame", (): void => {
  const { rig, restBones }: IBody = build(1);
  const wrist: IAutoMovieResolvedBone = restBones.find(
    (bone: IAutoMovieResolvedBone): boolean => bone.bone === "rightHand",
  )!;
  const elbow: IAutoMovieResolvedBone = restBones.find(
    (bone: IAutoMovieResolvedBone): boolean => bone.bone === "rightLowerArm",
  )!;
  assert.throws((): IHumanBodyRig => deriveHumanBodyRig({
    bones: rig.skeleton.bones,
    restBones: restBones.map((bone: IAutoMovieResolvedBone): IAutoMovieResolvedBone =>
      bone === wrist ? { ...bone, worldPosition: elbow.worldPosition } : bone),
    restFrames: rig.restFrames,
    jointAxes: rig.jointAxes,
    positions: [], indices: [], helpers: [], drivers: [], weights: [],
  }), /rightLowerArm.*rightHand/);
});

test("a helper inherits the measured radius of its registered segment", (): void => {
  const { rig, body }: IBody = build(1, 0.5, {
    name: "UpperArmFront", metahuman: "synthetic", segment: "lowerArm",
    parent: "bone", station: 0.5, angle: 0, depth: 0,
    axes: [1, 0, 0, 0, 1, 0], twistSwing: null,
  });
  const segment: IHumanBodySegment = body.segments.right.lowerArm;
  const positions: number[] = [];
  for (const station of [0, segment.length])
    for (const direction of [segment.anterior, segment.outward])
      for (let d: number = 0; d < 3; ++d)
        positions.push(segment.origin[d]! + station * segment.along[d]! + 0.03 * direction[d]!);
  const { radii }: IAutoMovieMeshSkin.IStrain = deriveHumanBodyStrain(rig, body, {
    joints: ["rightUpperArmFront"],
    boneIndices: new Array<number>(16).fill(0),
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  }, positions, [0, 1, 2, 2, 1, 3]);
  // The wave of length 60 mm loses half of its amplitude. The vertices
  // lie below two metres, so 1 pm covers the local frame roundoff.
  assert.ok(Math.abs(radii[0]! - 0.03 / Math.PI) < 1e-12);
});

test("uses one measured cross section for a family's helpers", (): void => {
  for (const scale of [1, 2]) {
    const { rig, body }: IBody = build(scale);
    const { origin, along, anterior, outward }: IHumanBodySegment =
      body.segments.left.upperArm;
    const radius: number = 0.05 * scale;
    const positions: number[] = [];
    for (const station of [0, scale])
      for (const direction of [anterior, outward])
        for (let d: number = 0; d < 3; ++d)
          positions.push(origin[d]! + station * along[d]! + radius * direction[d]!);
    const { maximum, radii }: IAutoMovieMeshSkin.IStrain = deriveHumanBodyStrain(rig, body, {
      joints: ["leftUpperArm", "leftUpperArmBack", "head"],
      boneIndices: [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
      weights: [0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0],
    }, positions, [0, 1, 2, 2, 1, 3]);
    assert.equal(maximum, 2);
    assert.equal(radii[2], 0);
    assert.equal(radii[0], radii[1]);
    const waveNumber: number = (2 * Math.PI) / (2 * radius);
    const gain: number = 1 / (1 + (waveNumber * radii[0]!) ** 2);
    assert.ok(Math.abs(gain - 0.5) < 1e-12, `diameter gain ${gain}`);
  }
});

test("a skin ray through a shared edge or corner crosses the box once", (): void => {
  const positions: number[] = box(1, 2, 2);
  assert.equal(isInsideHumanSkin(positions, INDICES, [0, 0, 0]), true);
  assert.equal(isInsideHumanSkin(positions, INDICES, [0, 1, 1]), true);
  assert.equal(isInsideHumanSkin(positions, INDICES, [-3, -3, -3]), false);
});

test("the arm station follows bone length and the radial offset follows skin depth", (): void => {
  const law: IHumanBodyHelperLaw = {
    name: "UpperArmFront", metahuman: "synthetic", segment: "upperArm",
    parent: "bone", station: 0.5, angle: 0, depth: 0.5,
    axes: [1, 0, 0, 0, 1, 0], twistSwing: null,
  };
  for (const width of [0.25, 0.5]) {
    const { body, restBones }: IBody = build(1, width, law);
    for (const helper of body.helpers) {
      const offset: Vector3 = restOffset(restBones, helper);
      // From (0,1.34,±0.15) to (0,1.10,±0.29), in the figure's axes.
      assert.ok(Math.abs(offset.x - width / 2) < 1e-12);
      assert.ok(Math.abs(offset.y + 0.12) < 1e-12);
      assert.ok(Math.abs(offset.z - (helper.bone === "leftUpperArmFront" ? -0.07 : 0.07)) < 1e-12);
    }
  }
});

test("a proximal helper uses the part of the reflected segment inside the skin", (): void => {
  const law: IHumanBodyHelperLaw = {
    name: "UpperArmFront", metahuman: "synthetic", segment: "upperArm",
    parent: "bone", station: -0.75, angle: 0, depth: 0.5,
    axes: [1, 0, 0, 0, 1, 0], twistSwing: null,
  };
  for (const [height, fraction] of [[2, 1], [1.46, 0.5]] as const) {
    const { body, restBones }: IBody = build(1, 0.5, law, height);
    for (const helper of body.helpers) {
      const p: Vector3 = restOffset(restBones, helper);
      const sign: number = helper.bone === "leftUpperArmFront" ? 1 : -1;
      assert.ok(Math.abs(p.x - 0.25) < 1e-12);
      assert.ok(Math.abs(p.y - 0.18 * fraction) < 1e-12, `rise ${p.y} m`);
      assert.ok(Math.abs(p.z - sign * 0.105 * fraction) < 1e-12);
    }
  }
});

test("every helper scales with the body while the twist fractions stay fixed", (): void => {
  const base: IHumanBodyRig = build(1).body;
  const larger: IHumanBodyRig = build(2).body;
  assert.equal(base.helpers.length, 86);
  for (const [i, helper] of base.helpers.entries()) {
    const other: IAutoMovieHelperBone = larger.helpers[i]!;
    assert.equal(helper.bone, other.bone);
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(Math.abs(2 * helper.rest.translation[axis] - other.rest.translation[axis]) < 1e-12);
    for (const axis of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(other.rest.rotation[axis] - helper.rest.rotation[axis]) < 1e-12);
    assert.equal(other.twistSwing?.source, helper.twistSwing?.source);
    for (const part of ["twist", "swing"] as const)
      assert.ok(Math.abs((other.twistSwing?.[part] ?? 0) - (helper.twistSwing?.[part] ?? 0)) < 1e-12);
  }
  for (const side of ["left", "right"] as const) {
    const arm: IAutoMovieHelperBone[] = base.helpers.filter(
      (helper: IAutoMovieHelperBone): boolean =>
        helper.bone === `${side}UpperArmTwist1` || helper.bone === `${side}UpperArmTwist2`,
    );
    assert.equal(arm.length, 2);
    assert.ok(Math.abs(arm[0]!.twistSwing!.twist + 0.8) < 1e-12);
    assert.ok(Math.abs(arm[1]!.twistSwing!.twist + 0.2) < 1e-12);
  }
});

/** The proximal and distal upper-arm helpers retain all swing and 20% and 80% of axial rotation. */
test("upper-arm helpers cancel only their share of twist under a simultaneous swing", (): void => {
  const { body, rig } = build(1);
  const neutral: IAutoMoviePose = { skeleton: rig.skeleton.id, root: null, joints: [] };
  const rest: IAutoMovieResolvedBone[] =
    AutoMovieCoreKinematics.prepareResolvePose(rig.skeleton)(neutral);
  const read: ReturnType<typeof AutoMovieCoreSkinning.prepareHelperLocals> =
    AutoMovieCoreSkinning.prepareHelperLocals(body.helpers, rest);
  function rotation(q: IAutoMovieQuaternion): Quaternion {
    return new Quaternion(q.x, q.y, q.z, q.w);
  }
  const axis: Vector3 = new Vector3(0, 1, 0);
  const swing: Quaternion = new Quaternion().setFromAxisAngle(new Vector3(3, 0, 4).normalize(), 0.73);
  for (const angle of [-1.1, 0.83]) {
    const posed: IAutoMovieResolvedBone[] = structuredClone(rest);
    const arm: IAutoMovieResolvedBone = posed.find(
      (bone: IAutoMovieResolvedBone): boolean => bone.bone === "rightUpperArm",
    )!;
    const turn: Quaternion = swing.clone().multiply(new Quaternion().setFromAxisAngle(axis, angle));
    const local: Quaternion = rotation(arm.localRotation).multiply(turn);
    arm.localRotation = { x: local.x, y: local.y, z: local.z, w: local.w };
    const frames: readonly IAutoMovieTransform[] = read(neutral, posed);
    for (const part of [1, 2]) {
      const index: number = body.helpers.findIndex(
        (helper: IAutoMovieHelperBone): boolean => helper.bone === `rightUpperArmTwist${part}`,
      );
      const actual: Quaternion = turn.clone().multiply(rotation(frames[index]!.rotation));
      const expected: Quaternion = swing.clone()
        .multiply(new Quaternion().setFromAxisAngle(axis, angle * (part === 1 ? 0.2 : 0.8)))
        .multiply(rotation(body.helpers[index]!.rest.rotation));
      assert.ok(1 - Math.abs(expected.dot(actual)) < 1e-12);
    }
  }
});

test("each body solver reproduces all its example turns, slides and scales after other poses", (): void => {
  const { body, rig } = build(1);
  assert.equal(body.drivers.length, 14);
  for (const driver of body.drivers) {
    const follow: (pose: IAutoMoviePose) => IAutoMoviePose = AutoMovieCoreKinematics.prepareResolveHelperFollow(
      { bones: rig.skeleton.bones, helpers: body.helpers, drivers: [driver] },
      rig.jointAxes, rig.restFrames,
    );
    const neutral: IAutoMoviePose = { skeleton: rig.skeleton.id, root: null, joints: [] };
    for (const example of driver.poses) {
      const actual: IAutoMovieHelperPose[] = follow({
        ...neutral, joints: [{ bone: driver.source, flexion: example.flexion, abduction: example.abduction, twist: example.twist }],
      }).helpers ?? [];
      assert.equal(actual.length, example.helpers.length, example.name);
      for (const expected of example.helpers) {
        const pose: IAutoMovieHelperPose = actual.find((p: IAutoMovieHelperPose): boolean => p.bone === expected.bone)!;
        for (const axis of ["flexion", "abduction", "twist"] as const)
          assert.ok(Math.abs((pose[axis] ?? 0) - (expected[axis] ?? 0)) < 1e-8, example.name);
        for (const axis of ["x", "y", "z"] as const) {
          assert.ok(Math.abs((pose.translation?.[axis] ?? 0) - (expected.translation?.[axis] ?? 0)) < 1e-10, example.name);
          assert.ok(Math.abs((pose.scale?.[axis] ?? 1) - (expected.scale?.[axis] ?? 1)) < 1e-10, example.name);
        }
      }
    }
    assert.deepEqual(follow(neutral), neutral);
  }
});

test("combined driver output at a bent joint is independent of the preceding pose", (): void => {
  const { body, rig } = build(1);
  const follow: (pose: IAutoMoviePose) => IAutoMoviePose =
    AutoMovieCoreKinematics.prepareResolveHelperFollow(
      { bones: rig.skeleton.bones, helpers: body.helpers, drivers: body.drivers },
      rig.jointAxes,
      rig.restFrames,
    );
  const pose: IAutoMoviePose = {
    skeleton: rig.skeleton.id,
    root: null,
    joints: [
      { bone: "rightUpperArm", flexion: 40, abduction: 60, twist: 20 },
      { bone: "rightLowerArm", flexion: 55, abduction: 0, twist: 20 },
      { bone: "leftUpperLeg", flexion: 80, abduction: 15, twist: 0 },
    ],
  };
  const expected: IAutoMoviePose = structuredClone(follow(pose));
  assert.ok(expected.helpers?.length);
  for (const driver of body.drivers) {
    for (const example of driver.poses) {
      follow({
        ...pose,
        joints: [{
          bone: driver.source,
          flexion: example.flexion,
          abduction: example.abduction,
          twist: example.twist,
        }],
      });
      assert.deepEqual(follow(pose), expected);
    }
  }
});

test("two exponential examples interpolate continuously and monotonically along their swing arc", (): void => {
  const { body, rig } = build(1);
  const follow: (pose: IAutoMoviePose) => IAutoMoviePose =
    AutoMovieCoreKinematics.prepareResolveHelperFollow({
      bones: rig.skeleton.bones,
      helpers: body.helpers,
      drivers: [{
        name: "bend",
        source: "rightLowerLeg",
        distance: "swing",
        kernel: "exponential",
        radius: 60,
        normalize: true,
        threshold: 0,
        poses: [
          { name: "rest", flexion: 0, abduction: 0, twist: 0, helpers: [] },
          {
            name: "bent",
            flexion: 60,
            abduction: 0,
            twist: 0,
            helpers: [{
              bone: "rightLowerLegKnee",
              flexion: 1,
              abduction: null,
              twist: null,
            }],
          },
        ],
      }],
    }, rig.jointAxes);
  let previous: number = 0;
  for (let i: number = 0; i <= 60; ++i) {
    const sample: IAutoMoviePose = follow({
      skeleton: rig.skeleton.id,
      root: null,
      joints: [{ bone: "rightLowerLeg", flexion: i, abduction: 0, twist: 0 }],
    });
    // On this arc, solving the two-by-two exponential system gives
    // normalized weights proportional to sinh(distance from the other end).
    const ratio: number = i / 60;
    const expected: number =
      Math.sinh(ratio) / (Math.sinh(ratio) + Math.sinh(1 - ratio));
    const actual: number = sample.helpers?.[0]?.flexion ?? 0;
    assert.ok(actual >= previous && actual <= 1);
    assert.ok(Math.abs(actual - expected) < 1e-9);
    previous = actual;
  }
});

test("a roll helper rejoins the arm before truncation and all seam copies use the same partition", (): void => {
  const { body } = build(1);
  const palette: AutoMovieSkinJoint[] = ["hips", "leftShoulder", "leftUpperArm", "leftUpperArmTwist", ...body.helpers.map((h: IAutoMovieHelperBone): AutoMovieSkinJoint => h.bone)];
  const weights: number[] = [0.25, 0.75, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  const boneIndices: number[] = [2, 3, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0];
  shareHumanBodySkinWeights({
    positions: [0.04, 1.22, -0.22, 0.04, 1.22, -0.22, 0.04, 1.22, -0.22],
    coincident: Int32Array.of(0, 0, 2), palette, paletteIndex: new Map(palette.map((joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i])),
    weights, boneIndices, share: body.share,
  });
  assert.equal(boneIndices.includes(3), false);
  assert.ok(weights[0]! > 0 && weights[0]! < 1);
  assert.ok(Math.abs(weights.slice(0, 4).reduce((sum: number, w: number): number => sum + w, 0)-1) < 1e-12);
  for (const offset of [4, 8]) {
    assert.deepEqual(weights.slice(offset, offset + 4), weights.slice(0, 4));
    assert.deepEqual(boneIndices.slice(offset, offset + 4), boneIndices.slice(0, 4));
  }
});

test("every family shares continuously across its segment axis", (): void => {
  const { body }: IBody = build(1);
  for (const law of HUMAN_BODY_WEIGHTS_METAHUMAN) {
    const { origin, along, anterior, outward, reference }: IHumanBodySegment =
      body.segments.left[law.segment];
    const bone: AutoMovieSkinJoint =
      law.family === "UpperChest"
        ? "upperChest"
        : law.family === "Hips"
          ? "hips"
          : (`left${law.family}` as AutoMovieSkinJoint);
    for (const direction of [anterior, outward]) {
      const shares: Map<AutoMovieSkinJoint, number>[] = [1e-9, -1e-9].map(
        (offset: number): Map<AutoMovieSkinJoint, number> => {
          const point: [number, number, number] = [0, 0, 0];
          for (let d: number = 0; d < 3; ++d)
            point[d] = origin[d]! + 0.5 * reference * along[d]! + offset * direction[d]!;
          const weights: Map<AutoMovieSkinJoint, number> = new Map([[bone, 1]]);
          body.share(point, weights);
          return weights;
        },
      );
      for (const [joint, share] of shares[0]!)
        assert.ok(
          Math.abs(share - (shares[1]!.get(joint) ?? 0)) < 1e-6,
          `${law.family} ${joint}: ${share} against ${shares[1]!.get(joint)}`,
        );
    }
  }
});

test("a symmetric helper pair tied across the fourth slot leaves the midline symmetric", (): void => {
  const palette: AutoMovieSkinJoint[] = ["hips", "spine", "chest", "leftPectoral", "rightPectoral"];
  const weights: number[] = [1, 0, 0, 0];
  const boneIndices: number[] = [0, 0, 0, 0];
  shareHumanBodySkinWeights({
    positions: [0, 1.3, 0], coincident: Int32Array.of(0), palette, paletteIndex: new Map(palette.map((joint: AutoMovieSkinJoint, i: number): [AutoMovieSkinJoint, number] => [joint, i])),
    weights, boneIndices,
    share(_point: readonly [number, number, number], map: Map<AutoMovieSkinJoint, number>): void {
      map.set("hips", 0.4); map.set("spine", 0.25); map.set("chest", 0.15);
      map.set("leftPectoral", 0.1); map.set("rightPectoral", 0.1);
    },
  });
  assert.ok(boneIndices.every((index: number): boolean => index < 3));
});

test("quadratic-logit share laws match the independent Newton fit at five representative stations", (): void => {
  const { body }: IBody = build(1);
  // Reference shares computed independently by an offline unrounded multinomial
  // Newton + Armijo fit on MetaHuman body weights (tolerance 2e-3 bounds the
  // softmax perturbation from 4-decimal rounding of stored coefficients in
  // HUMAN_BODY_WEIGHTS_METAHUMAN across 10 basis terms). For Shoulder+UpperArm
  // (evaluated in the upperArm frame after the upperChest girdle boundary),
  // conditional: true normalizes over the family's own members so the test
  // verifies the conditional within-family law independently of the synthetic
  // tube's chest-to-arm offset.
  const cases: readonly {
    family: string;
    segment: keyof IHumanBodyRig["segments"]["left"];
    bone: AutoMovieSkinJoint;
    probe: readonly [number, number, number];
    conditional?: boolean;
    expected: Readonly<Record<string, number>>;
  }[] = [
    {
      family: "Shoulder+UpperArm (medial)",
      segment: "upperArm",
      bone: "leftShoulder",
      probe: [-0.2, 0, 0.25],
      conditional: true,
      expected: {
        leftShoulder: 0.678657,
        leftShoulderOuter: 0.041698,
        leftShoulderScapula: 0.00605,
        leftUpperArmBack: 0.006847,
        leftUpperArmFront: 0.10215,
        leftUpperArmInner: 0,
        leftUpperArmOuter: 0.162878,
        leftUpperArmTwist1Corrective: 0.001607,
        leftUpperArmTwist2Corrective: 0,
        leftUpperArmTriceps: 0,
        leftUpperArmBiceps: 0,
      },
    },
    {
      family: "Shoulder+UpperArm (deltoid)",
      segment: "upperArm",
      bone: "leftUpperArm",
      probe: [0.25, -0.15, 0.15],
      conditional: true,
      expected: {
        leftShoulder: 0.028352,
        leftShoulderOuter: 0,
        leftShoulderScapula: 0.002428,
        leftUpperArmBack: 0.204815,
        leftUpperArmFront: 0.002284,
        leftUpperArmInner: 0,
        leftUpperArmOuter: 0.38028,
        leftUpperArmTwist1Corrective: 0.329401,
        leftUpperArmTwist2Corrective: 0.047121,
        leftUpperArmTriceps: 0.002098,
        leftUpperArmBiceps: 0.002566,
      },
    },
    {
      family: "LowerLeg",
      segment: "lowerLeg",
      bone: "leftLowerLeg",
      probe: [0.35, 0.12, -0.08],
      expected: {
        leftLowerLegKnee: 0.009178,
        leftLowerLegKneeBack: 0.000364,
        leftLowerLegTwist1: 0.507781,
        leftLowerLegTwist1Corrective: 0,
        leftLowerLegTwist2: 0.482677,
      },
    },
    {
      family: "Foot",
      segment: "foot",
      bone: "leftFoot",
      probe: [0.2, 0.05, 0.1],
      expected: {
        leftFoot: 0.761596,
        leftAnkleBack: 0.000017,
        leftAnkleFront: 0.238387,
      },
    },
    {
      family: "UpperChest+Chest (upper anterior thorax, Stage-1 * Stage-2)",
      segment: "upperChest",
      bone: "upperChest",
      probe: [-0.3, 0.25, 0.3],
      expected: {
        upperChest: 0.250117,
        chest: 0.007059,
        leftPectoral: 0.570993,
        rightPectoral: 0,
        leftLatissimus: 0.07452,
        rightLatissimus: 0,
      },
    },
    {
      family: "UpperChest+Chest (lower thorax via chest companion, Stage-1 * Stage-2)",
      segment: "upperChest",
      bone: "chest",
      probe: [-0.75, 0.05, 0.3],
      expected: {
        upperChest: 0.146085,
        chest: 0.846304,
        leftPectoral: 0,
        rightPectoral: 0,
        leftLatissimus: 0.00541,
        rightLatissimus: 0,
      },
    },
    {
      family: "UpperChest+Chest (back-medial trapezius, Stage-1 * Stage-2)",
      segment: "upperChest",
      bone: "upperChest",
      probe: [0.15, -0.15, 0.35],
      expected: {
        upperChest: 0.282367,
        chest: 0.000106,
        leftPectoral: 0,
        rightPectoral: 0,
        leftLatissimus: 0.006483,
        rightLatissimus: 0,
      },
    },
    {
      family: "UpperChest+Chest (lateral axilla floor, Stage-1 * Stage-2)",
      segment: "upperChest",
      bone: "upperChest",
      probe: [-0.3, -0.05, 0.5],
      expected: {
        upperChest: 0.060556,
        chest: 0.004914,
        leftPectoral: 0.00004,
        rightPectoral: 0,
        leftLatissimus: 0.109947,
        rightLatissimus: 0,
      },
    },
    {
      family: "Hips (anterior groin)",
      segment: "hips",
      bone: "hips",
      probe: [-0.25, 0.45, 0.1],
      expected: {
        hips: 0.770905,
        leftUpperLegInner: 0.163061,
        leftUpperLegBack: 0.007292,
        rightUpperLegInner: 0.055375,
        rightUpperLegBack: 0.003367,
      },
    },
    {
      family: "Hips (posterior gluteal)",
      segment: "hips",
      bone: "hips",
      probe: [-0.15, -0.5, 0.15],
      expected: {
        hips: 0.788984,
        leftUpperLegInner: 0.013446,
        leftUpperLegBack: 0.154094,
        rightUpperLegInner: 0.002956,
        rightUpperLegBack: 0.04052,
      },
    },
  ];
  for (const item of cases) {
    const seg: IHumanBodySegment = body.segments.left[item.segment];
    const point: [number, number, number] = [0, 0, 0];
    for (let d: number = 0; d < 3; ++d)
      point[d] =
        seg.origin[d]! +
        seg.reference *
          (item.probe[0] * seg.along[d]! +
            item.probe[1] * seg.anterior[d]! +
            item.probe[2] * seg.outward[d]!);
    const weights: Map<AutoMovieSkinJoint, number> = new Map([[item.bone, 1]]);
    body.share(point, weights);
    const scaleLeft: number = item.conditional
      ? Object.keys(item.expected).reduce(
          (acc: number, joint: string): number =>
            acc + (weights.get(joint as AutoMovieSkinJoint) ?? 0),
          0,
        )
      : 1;
    assert.ok(scaleLeft > 0.5, `${item.family} conditional mass ${scaleLeft}`);
    for (const [joint, expected] of Object.entries(item.expected)) {
      const actual: number = (weights.get(joint as AutoMovieSkinJoint) ?? 0) / scaleLeft;
      assert.ok(
        Math.abs(actual - expected) < 2e-3,
        `${item.family} ${joint}: got ${actual}, expected ${expected}`,
      );
    }
    // Bilateral reflection across the sagittal plane must yield identical shares on the right side.
    const rightSeg: IHumanBodySegment = body.segments.right[item.segment];
    const rightPoint: [number, number, number] = [0, 0, 0];
    for (let d: number = 0; d < 3; ++d)
      rightPoint[d] =
        rightSeg.origin[d]! +
        rightSeg.reference *
          (item.probe[0] * rightSeg.along[d]! +
            item.probe[1] * rightSeg.anterior[d]! +
            item.probe[2] * rightSeg.outward[d]!);
    const rightBone: AutoMovieSkinJoint =
      item.bone === "upperChest" || item.bone === "chest" || item.bone === "hips"
        ? item.bone
        : (item.bone.replace(/^left/, "right") as AutoMovieSkinJoint);
    const rightWeights: Map<AutoMovieSkinJoint, number> = new Map([[rightBone, 1]]);
    body.share(rightPoint, rightWeights);
    const mirrorJoint = (joint: string): AutoMovieSkinJoint =>
      (joint.startsWith("left")
        ? joint.replace(/^left/, "right")
        : joint.startsWith("right")
          ? joint.replace(/^right/, "left")
          : joint) as AutoMovieSkinJoint;
    const scaleRight: number = item.conditional
      ? Object.keys(item.expected).reduce(
          (acc: number, joint: string): number =>
            acc + (rightWeights.get(mirrorJoint(joint)) ?? 0),
          0,
        )
      : 1;
    for (const [joint, expected] of Object.entries(item.expected)) {
      const mirrored: AutoMovieSkinJoint = mirrorJoint(joint);
      const actual: number = (rightWeights.get(mirrored) ?? 0) / scaleRight;
      assert.ok(
        Math.abs(actual - expected) < 2e-3,
        `${item.family} mirrored ${mirrored}: got ${actual}, expected ${expected}`,
      );
    }
  }
});

test("central hips law composes additively with thigh weights and preserves thigh strain radii", (): void => {
  const { rig, body }: IBody = build(1);
  const seg: IHumanBodySegment = body.segments.left.hips;
  const point: [number, number, number] = [
    seg.origin[0] + seg.reference * (-0.25 * seg.along[0] + 0.45 * seg.anterior[0] + 0.1 * seg.outward[0]),
    seg.origin[1] + seg.reference * (-0.25 * seg.along[1] + 0.45 * seg.anterior[1] + 0.1 * seg.outward[1]),
    seg.origin[2] + seg.reference * (-0.25 * seg.along[2] + 0.45 * seg.anterior[2] + 0.1 * seg.outward[2]),
  ];
  const hipsOnly: Map<AutoMovieSkinJoint, number> = new Map([["hips", 0.6]]);
  const thighOnly: Map<AutoMovieSkinJoint, number> = new Map([["leftUpperLeg", 0.4]]);
  const combined: Map<AutoMovieSkinJoint, number> = new Map([
    ["hips", 0.6],
    ["leftUpperLeg", 0.4],
  ]);
  body.share(point, hipsOnly);
  body.share(point, thighOnly);
  body.share(point, combined);
  let sum: number = 0;
  for (const [joint, weight] of combined) {
    sum += weight;
    const expected: number = (hipsOnly.get(joint) ?? 0) + (thighOnly.get(joint) ?? 0);
    assert.ok(
      Math.abs(weight - expected) < 1e-12,
      `additive share mismatch for ${joint}: ${weight} vs ${expected}`,
    );
  }
  assert.ok(Math.abs(sum - 1) < 1e-12);

  // Build two distinct cylinders: radius 0.12 m around hips and radius 0.05 m around leftUpperLeg.
  // Verify leftUpperLegInner inherits leftUpperLeg's radius rather than hips's larger radius.
  const thighSeg: IHumanBodySegment = body.segments.left.upperLeg;
  const positions: number[] = [];
  const indices: number[] = [];
  const addQuad = (s: IHumanBodySegment, r: number, base: number): void => {
    for (const station of [0, 0.2])
      for (const dir of [s.anterior, s.outward])
        for (let d: number = 0; d < 3; ++d)
          positions.push(s.origin[d]! + station * s.along[d]! + r * dir[d]!);
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  };
  addQuad(seg, 0.12, 0);
  addQuad(thighSeg, 0.05, 4);
  const strain: IAutoMovieMeshSkin.IStrain = deriveHumanBodyStrain(
    rig,
    body,
    {
      joints: ["hips", "leftUpperLeg", "leftUpperLegInner", "leftUpperLegBack"],
      boneIndices: [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0,
      ],
      weights: [
        1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
        0.5, 0.25, 0.25, 0, 0.5, 0.25, 0.25, 0, 0.5, 0.25, 0.25, 0, 0.5, 0.25, 0.25, 0,
      ],
    },
    positions,
    indices,
  );
  assert.ok(Math.abs(strain.radii[0]! - 0.12 / Math.PI) < 1e-12);
  assert.ok(Math.abs(strain.radii[1]! - 0.05 / Math.PI) < 1e-12);
  assert.strictEqual(strain.radii[2], strain.radii[1]);
  assert.strictEqual(strain.radii[3], strain.radii[1]);
});

test("upper-chest inter-shoulder frame is invariant to spine subdivision and preserves shoulder strain radii", (): void => {
  const { rig, body }: IBody = build(1);
  const seg: IHumanBodySegment = body.segments.left.upperChest;
  const leftArm: IAutoMovieResolvedBone = AutoMovieCoreKinematics.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  )({ skeleton: rig.skeleton.id, root: null, joints: [] }).find(
    (bone: IAutoMovieResolvedBone): boolean => bone.bone === "leftUpperArm",
  )!;
  const rightArm: IAutoMovieResolvedBone = AutoMovieCoreKinematics.prepareResolvePose(
    rig.skeleton,
    rig.jointAxes,
    rig.restFrames,
  )({ skeleton: rig.skeleton.id, root: null, joints: [] }).find(
    (bone: IAutoMovieResolvedBone): boolean => bone.bone === "rightUpperArm",
  )!;
  const expectedSpan: number = Math.hypot(
    leftArm.worldPosition.x - rightArm.worldPosition.x,
    leftArm.worldPosition.y - rightArm.worldPosition.y,
    leftArm.worldPosition.z - rightArm.worldPosition.z,
  );
  assert.ok(Math.abs(seg.reference - expectedSpan) < 1e-12);
  assert.ok(Math.abs(seg.origin[1] - 0.5 * (leftArm.worldPosition.y + rightArm.worldPosition.y)) < 1e-12);

  // Additive composition with Shoulder family and strain-radius preservation.
  const point: [number, number, number] = [
    seg.origin[0] + seg.reference * (0.15 * seg.along[0] - 0.15 * seg.anterior[0] + 0.35 * seg.outward[0]),
    seg.origin[1] + seg.reference * (0.15 * seg.along[1] - 0.15 * seg.anterior[1] + 0.35 * seg.outward[1]),
    seg.origin[2] + seg.reference * (0.15 * seg.along[2] - 0.15 * seg.anterior[2] + 0.35 * seg.outward[2]),
  ];
  const ucOnly: Map<AutoMovieSkinJoint, number> = new Map([["upperChest", 0.5]]);
  const shOnly: Map<AutoMovieSkinJoint, number> = new Map([["leftShoulder", 0.5]]);
  const combined: Map<AutoMovieSkinJoint, number> = new Map([
    ["upperChest", 0.5],
    ["leftShoulder", 0.5],
  ]);
  body.share(point, ucOnly);
  body.share(point, shOnly);
  body.share(point, combined);
  for (const [joint, weight] of combined) {
    const expected: number = (ucOnly.get(joint) ?? 0) + (shOnly.get(joint) ?? 0);
    assert.ok(
      Math.abs(weight - expected) < 1e-12,
      `additive upperChest+Shoulder mismatch for ${joint}: ${weight} vs ${expected}`,
    );
  }
  const armSeg: IHumanBodySegment = body.segments.left.upperArm;
  const positions: number[] = [];
  const indices: number[] = [];
  const addQuad = (s: IHumanBodySegment, r: number, base: number): void => {
    for (const station of [0, 0.2])
      for (const dir of [s.anterior, s.outward])
        for (let d: number = 0; d < 3; ++d)
          positions.push(s.origin[d]! + station * s.along[d]! + r * dir[d]!);
    indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  };
  addQuad(seg, 0.15, 0);
  addQuad(armSeg, 0.05, 4);
  const strain: IAutoMovieMeshSkin.IStrain = deriveHumanBodyStrain(
    rig,
    body,
    {
      joints: ["upperChest", "leftLatissimus", "leftShoulder", "leftUpperArm"],
      boneIndices: [
        0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0,
        2, 3, 0, 0, 2, 3, 0, 0, 2, 3, 0, 0, 2, 3, 0, 0,
      ],
      weights: [
        0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0,
        0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0.5, 0.5, 0, 0,
      ],
    },
    positions,
    indices,
  );
  assert.ok(Math.abs(strain.radii[0]! - 0.15 / Math.PI) < 1e-12);
  assert.strictEqual(strain.radii[1], strain.radii[0]);
  assert.ok(Math.abs(strain.radii[2]! - 0.05 / Math.PI) < 1e-12);
  assert.strictEqual(strain.radii[3], strain.radii[2]);
});

test("upper-girdle chain-rule boundary shifts axilla onto arm and decays UpperArm off anterior chest", (): void => {
  const { body }: IBody = build(1);
  const seg: IHumanBodySegment = body.segments.left.upperChest;
  const pointAt = (s: number, a: number, o: number): [number, number, number] => [
    seg.origin[0] + seg.reference * (s * seg.along[0] + a * seg.anterior[0] + o * seg.outward[0]),
    seg.origin[1] + seg.reference * (s * seg.along[1] + a * seg.anterior[1] + o * seg.outward[1]),
    seg.origin[2] + seg.reference * (s * seg.along[2] + a * seg.anterior[2] + o * seg.outward[2]),
  ];
  const sumPrefix = (weights: Map<AutoMovieSkinJoint, number>, prefix: string): number => {
    let total: number = 0;
    for (const [joint, w] of weights) if (joint.startsWith(prefix)) total += w;
    return total;
  };
  const armMass = (s: number, a: number, o: number): number => {
    const w: Map<AutoMovieSkinJoint, number> = new Map([["upperChest", 1]]);
    body.share(pointAt(s, a, o), w);
    return sumPrefix(w, "leftShoulder") + sumPrefix(w, "leftUpperArm");
  };
  const upperArmOnly = (s: number, a: number, o: number): number => {
    const w: Map<AutoMovieSkinJoint, number> = new Map([["upperChest", 1]]);
    body.share(pointAt(s, a, o), w);
    return sumPrefix(w, "leftUpperArm");
  };
  // Axilla floor transfers smoothly to Shoulder+UpperArm (matching Friedman RDA MAP fit 0.824543).
  assert.ok(Math.abs(armMass(-0.3, -0.05, 0.5) - 0.824543) < 2e-3);
  // Lower thorax / waist retains > 99.5% on Torso.
  assert.ok(armMass(-0.75, 0.05, 0.3) < 0.005);
  // Distal lateral arm retains > 99% on Shoulder+UpperArm.
  assert.ok(armMass(-0.45, 0, 0.85) > 0.99);
  // Projecting anterior chest / breast extrusion (a = 0.20 -> 0.50) decays UpperArm strictly monotonically.
  const anteriorSweep: number[] = [0.2, 0.3, 0.4, 0.5].map((a: number): number =>
    upperArmOnly(-0.35, a, 0.35),
  );
  for (let i: number = 1; i < anteriorSweep.length; ++i)
    assert.ok(
      anteriorSweep[i]! < anteriorSweep[i - 1]!,
      `UpperArm anterior extrusion must decay: ${anteriorSweep.join(" -> ")}`,
    );
  assert.ok(anteriorSweep[2]! < 0.05, `breast UpperArm leak ${anteriorSweep[2]}`);
});

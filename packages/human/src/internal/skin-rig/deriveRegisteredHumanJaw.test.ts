import { AutoMovieGeometryKinematicsOperations, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanJawArticulation,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinJaw,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstanceSnapshot,
  IAutoMovieHumanToothPlacement,
  IAutoMovieMotionSample,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanJawPose } from "../../skeleton/pose/AutoMovieHumanJawPose";
import type { IHumanRigidMotion } from "../face-units/IHumanRigidMotion";
import { humanSkeletonMathRotate } from "../kinematics/skeleton-math/humanSkeletonMathRotate";
import { createHumanSkinTubeFace } from "../test/skin-rig/createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "../test/skin-rig/createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "../test/skin-rig/createHumanSkinTubeMesh";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanJawRig } from "./IHumanJawRig";
import { skinShapeSteps } from "./archive/skinShapeSteps";
import { deriveHumanSkinSkeleton } from "./deriveHumanSkinSkeleton";
import { deriveHumanVisemeJaws } from "./deriveHumanVisemeJaws";
import { deriveRegisteredHumanJaw } from "./deriveRegisteredHumanJaw";
import { humanVisemeJoints } from "./humanVisemeJoints";
import { prepareHumanExpression } from "./prepareHumanExpression";
import { prepareHumanSkin } from "./prepareHumanSkin";

type Registration = IAutoMovieHumanPreparedSkinJaw.IRegistration;

function registration(): Registration {
  return {
    type: "central-edge-ruler-v2",
    head: { mouthOpening: 48, mandibularLaterotrusion: 9 },
    leftCondyle: [0, 1540, -45],
    rightCondyle: [0, 1540, 45],
    occlusalForward: [1, 0, 0],
    opening: { observation: "trial", source: "measured", separation: 48, slide: [8, -4] },
  };
}

/** Four independent synthetic crowns. Edge midpoints are (100,1518,0) and (98,1520,0). */
function incisors(): IAutoMovieHumanToothPlacement[] {
  const teeth: IAutoMovieHumanToothPlacement[] = [];
  for (const jaw of ["upper", "lower"] as const)
    for (const side of [-1, 1])
      teeth.push({
        jaw,
        name: jaw + (side > 0 ? ".right." : ".left.") + "centralIncisor",
        neck: jaw === "upper" ? [100, 1528, 4 * side] : [98, 1510, 4 * side],
        axis: [0, jaw === "upper" ? -1 : 1, 0],
        out: [1, 0, 0],
        along: [0, 0, side],
        crown: { name: "centralIncisor", kind: "incisor", width: 8, depth: 6, height: 10, neck: 6 },
      });
  return teeth;
}

test("the native jaw must match the effective hinge of the calibrated opening", (): void => {
  const fixed: Registration = registration();
  fixed.opening.slide = [0, 0];
  const centre: AutoMovieVector3Tuple = [0, 1.54, 0];
  const jaw: IHumanJawRig = deriveRegisteredHumanJaw({ teeth: incisors() }, fixed, centre);
  assert.ok(Math.abs(jaw.reach - Math.hypot(98, 20) / 1000) < 1e-12);
  assert.throws(
    () => deriveRegisteredHumanJaw({ teeth: incisors() }, registration(), centre),
    /registered bind pivot/u,
  );
});

test("neutral-relative opening stays continuous below the rest separation", (): void => {
  const teeth: IAutoMovieHumanToothPlacement[] = incisors();
  let reads: number = 0;
  const jaw: IHumanJawRig = deriveRegisteredHumanJaw({
    get teeth(): IAutoMovieHumanToothPlacement[] {
      ++reads;
      return teeth;
    },
  }, registration());
  const prepared: Pick<IAutoMovieHumanPreparedSkin, "jaw"> = { jaw: jaw.registration!.metric };
  const before: number = reads;
  assert.equal(before, 1);
  for (const opening of [0, 0.001, 1, 3, 12, 6, 2, 0.25, 0]) {
    const { flexion }: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(prepared, { opening });
    const a: number = flexion * Math.PI / 180;
    const x: number = 98 - jaw.pivot[0] * 1000;
    const y: number = 1520 - jaw.pivot[1] * 1000;
    const dx: number = x * Math.cos(a) + y * Math.sin(a) - x;
    const dy: number = y * Math.cos(a) - x * Math.sin(a) - y;
    assert.ok(Math.abs(Math.hypot(dx, dy) - opening) < 1e-10);
    assert.ok(Math.abs(Math.hypot(dx - 2, dy + 2) -
      AutoMovieHumanJawPose.separation(prepared, flexion)) < 1e-10);
  }
  assert.equal(reads, before);
});

/** Channels of a registered jaw besides its opening, and what is noted about them. */
function sidesOf(
  mouth: Parameters<typeof deriveRegisteredHumanJaw>[0], input: Registration,
): { channels: string[]; notes: string[]; metric: IAutoMovieHumanPreparedSkinJaw.IInterincisal } {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const { channels, registration: made } = deriveRegisteredHumanJaw(mouth, input, undefined, notes);
  return { channels: channels.slice(1).map(({ channel }) => channel), notes: notes.map(({ contract, detail }) => `${contract}: ${detail}`), metric: made!.metric };
}

test("a numerical turn cannot conceal a protrusion through an overlapping incisor", (): void => {
  const input: Registration = registration();
  input.protrusion = { rotation: [1e-12, 0, 0, 1], slide: [8.5, 0, 0] };
  const { channels, notes } = sidesOf({ teeth: incisors() }, input);
  assert.deepEqual(channels, ["jawForward"]);
  assert.equal(notes.length, 1);
  assert.match(notes[0]!, /jawForward: .*through the edge of the upper/u);
});

test("a registered motion that cannot be drawn is left out and named", (): void => {
  const turned = (angle: number): IAutoMovieHumanPreparedSkinJaw.IExcursion => ({
    rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)], slide: [0, 0, 0],
  });
  const [left, right] = [turned(0.09), turned(-0.09)];
  for (const [lateral, names] of [
    [{ left, right: left }, [/jawRight: .*without a turn/u, /jawRight: .*other way/u, /jawLeft: .*other side/u]],
    [{ left: { ...left, rotation: [0, 0, 0, 2] }, right }, [/jawLeft: .*unit length/u, /jawRight: .*other side/u]],
    [{ left: turned(0.5), right: turned(-0.5) }, [/jawLeft, jawRight: .*further than 25 mm/u]],
  ] as [NonNullable<Registration["lateral"]>, RegExp[]][]) {
    const { channels, notes, metric } = sidesOf({ teeth: incisors() }, { ...registration(), lateral });
    assert.deepEqual([channels, metric.left, metric.right, metric.lateral], [[], 0, 0, 0]);
    assert.equal(notes.length, names.length, notes.join("\n"));
    names.forEach((name, i) => assert.match(notes[i]!, name));
  }
});

test("edge-to-edge rest and measured maximum both invert on the increasing branch", (): void => {
  const teeth: IAutoMovieHumanToothPlacement[] = incisors();
  for (const tooth of teeth)
    if (tooth.jaw === "upper") {
      tooth.neck[0] = 98;
      tooth.neck[1] = 1530;
    }
  const input: Registration = registration();
  input.opening.slide = [0, 0];
  const jaw: IHumanJawRig = deriveRegisteredHumanJaw({ teeth }, input);
  const prepared: Pick<IAutoMovieHumanPreparedSkin, "jaw"> = { jaw: jaw.registration!.metric };
  for (const flexion of [0, jaw.flexionLimit]) {
    const distance: number = AutoMovieHumanJawPose.separation(prepared, flexion);
    const pose: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.readSeparation(prepared, distance);
    assert.ok(Math.abs(flexion - pose.flexion) < 1e-11);
  }
});

test("a nearly sagittal condyle line cannot determine the sagittal hinge", (): void => {
  const input: Registration = registration();
  input.leftCondyle = [0, 1495, -1e-12];
  input.rightCondyle = [0, 1585, 1e-12];
  assert.throws(() => deriveRegisteredHumanJaw({ teeth: incisors() }, input), /condyle axis/u);
});

test("paired yaw endpoints support different left and right excursions", (): void => {
  const input: Registration = registration();
  function yaw(angle: number): IAutoMovieHumanPreparedSkinJaw.IExcursion {
    return {
      rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)],
      slide: [0, 0, 0],
    };
  }
  input.head.mandibularLaterotrusion = 9;
  input.lateral = { left: yaw(Math.asin(9 / 98)), right: yaw(Math.asin(-6 / 98)) };
  const jaw: IHumanJawRig = deriveRegisteredHumanJaw({ teeth: incisors() }, input);
  const prepared: Pick<IAutoMovieHumanPreparedSkin, "jaw"> = { jaw: jaw.registration!.metric };
  const left: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(prepared, { lateralExcursion: 4.5 });
  const right: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(prepared, { lateralExcursion: -3 });
  assert.ok(Math.abs(left.jawLeft - 0.5) < 1e-12);
  assert.ok(Math.abs(right.jawRight - 0.5) < 1e-12);
  const past: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(prepared, { lateralExcursion: -7 });
  assert.equal(past.jawRight, 1);
  assert.equal(past.diagnostics?.length, 1);
  // The motions that were observed outweigh a limit that differs from them.
  input.head.mandibularLaterotrusion = 10;
  const { channels, notes, metric } = sidesOf({ teeth: incisors() }, input);
  assert.deepEqual(channels, ["jawLeft", "jawRight"]);
  assert.ok(Math.abs(metric.lateral - 9) < 1e-9 && metric.lateral === metric.left, `${metric.lateral}`);
  assert.equal(notes.length, 1);
  assert.match(notes[0]!, /9\.00 mm aside and the head names 10\.00 mm/u);
});

test("a donor speech slide cannot supply an unobserved jaw excursion", (): void => {
  const jaw: IHumanJawRig = deriveRegisteredHumanJaw({ teeth: incisors() }, registration());
  const motions: IHumanJawRig.IMotion[] = deriveHumanVisemeJaws(
    jaw, (name: string): IHumanRigidMotion | null => name === "viseme_aa"
      ? { rotation: [0, 0, 0, 1], translation: [0.01, 0, 0.02] } : null,
  );
  assert.ok(V.norm(motions[0]!.incisorShift) < 1e-12);
  assert.ok(V.norm(motions[0]!.residual) < 1e-12);
});

test("a skinned tooth follows neutral travel, paired yaw and the spoken opening arc", (): void => {
  const face: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  // In this symmetric mouth the left edge and the midpoint share X and Y.
  function tip(name: string): [number, number] {
    const tooth: IAutoMovieHumanToothPlacement = face.mouth.teeth.find(
      (entry: IAutoMovieHumanToothPlacement): boolean => entry.name === name,
    )!;
    return [
      tooth.neck[0] + tooth.axis[0] * tooth.crown.height,
      tooth.neck[1] + tooth.axis[1] * tooth.crown.height,
    ];
  }
  const [x, y]: [number, number] = tip("lower.left.centralIncisor");
  const [u, v]: [number, number] = tip("upper.left.centralIncisor");
  function yaw(distance: number): IAutoMovieHumanPreparedSkinJaw.IExcursion {
    const half: number = Math.asin(distance / x) / 2;
    return { rotation: [0, Math.sin(half), 0, Math.cos(half)], slide: [0, 0, 0] };
  }
  const skin: IAutoMovieHumanPreparedSkin = prepareHumanSkin(
    createHumanSkinTubeMesh(), createHumanSkinTubeFrames(), {
      ...face,
      jaw: { ...registration(), lateral: { left: yaw(9), right: yaw(-6) } },
      contact: false,
      mouthPieces: [{
        name: "mouth.teeth.lower",
        indices: [0, 1, 2],
        positions: [
          x / 1000, y / 1000, 0,
          (x - 5) / 1000, y / 1000, 0,
          x / 1000, (y - 10) / 1000, 0,
        ],
      }],
    },
  );
  const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
  const rest: IAutoMovieHumanSkinInstanceSnapshot = instance.snapshot();
  function position(): AutoMovieVector3Tuple {
    const vertex: Float64Array = instance.partPositions("mouth.teeth.lower");
    return [vertex[0]! * 1000, vertex[1]! * 1000, vertex[2]! * 1000];
  }
  // At 1–2 metres binary32 base coordinates have 2^-23 metre spacing.
  // One spacing bounds the Euclidean error of three half-ulp roundings.
  const tolerance: number = 1000 * 2 ** -23;
  // A shape stores each coordinate in whole steps, so it misses by half of one.
  const step: number = 1000 / skinShapeSteps("positions") / 2;
  try {
    assert.equal(skin.jaw.type, "central-edge-ruler-v2");
    const origin: AutoMovieVector3Tuple = position();
    for (const opening of [0.001, 1, 12, skin.jaw.travel, 0]) {
      const { flexion }: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(skin, { opening });
      assert.ok(instance.patch({ joints: [{ bone: "jaw", flexion, abduction: 0, twist: 0 }] }).success);
      const point: AutoMovieVector3Tuple = position();
      assert.ok(Math.abs(V.distance(point, origin) - opening) <= tolerance);
      if (opening === skin.jaw.travel)
        assert.ok(Math.abs(V.distance(point, [u, v, 0]) - 48) <= tolerance);
    }
    for (const [channel, expected] of [["jawLeft", -9], ["jawRight", 6]] as const) {
      assert.ok(instance.restore(rest).success);
      assert.ok(instance.patch({ expressionWeights: { [channel]: 1 } }).success);
      assert.ok(Math.abs(position()[2] - expected) <= tolerance + step);
    }
    assert.ok(instance.restore(rest).success);
    assert.ok(instance.patch({ expressionWeights: { viseme_aa: 1 } }).success);
    const speech: AutoMovieVector3Tuple = position();
    assert.ok(speech[1] < origin[1] - tolerance);
    assert.ok(Math.abs(speech[2]) <= tolerance);
    // The same measured chord must reproduce the full speech position
    // through the direct joint API, including its front-to-back component.
    const direct: IAutoMovieHumanJawArticulation =
      AutoMovieHumanJawPose.read(skin, { opening: V.distance(origin, speech) });
    assert.ok(instance.restore(rest).success);
    assert.ok(instance.patch({
      joints: [{ bone: "jaw", flexion: direct.flexion, abduction: 0, twist: 0 }],
    }).success);
    assert.ok(V.distance(position(), speech) <= tolerance);
  } finally {
    instance.dispose();
  }
});

test("the resolved jaw reproduces both condyles and the incisor in a tilted frame", (): void => {
  for (const side of [-1, 1]) {
    // Rotate the entire experiment about X. The lower midline is displaced
    // sideways by 1.7 mm relative to the upper one. Overbite is 2 mm.
    function point(x: number, y: number, z: number): AutoMovieVector3Tuple {
      return [x, 1540 + 0.8 * y - 0.6 * side * z, 0.6 * side * y + 0.8 * z];
    }
    const theta: number = 0.6;
    const lower: AutoMovieVector3Tuple = point(98, -20, 1.2 * side);
    const upper: AutoMovieVector3Tuple = point(101, -22, -0.5 * side);
    const end: AutoMovieVector3Tuple = point(
      98 * Math.cos(theta) - 20 * Math.sin(theta) + 8,
      -98 * Math.sin(theta) - 20 * Math.cos(theta) - 4,
      1.2 * side,
    );
    const input: Registration = registration();
    input.leftCondyle = point(0, 0, -45);
    input.rightCondyle = point(0, 0, 45);
    input.head.mouthOpening = input.opening.separation = V.distance(upper, end);
    const teeth: IAutoMovieHumanToothPlacement[] = createHumanSkinTubeFace().mouth.teeth
      .filter((t: IAutoMovieHumanToothPlacement): boolean => t.name.endsWith(".centralIncisor"))
      .reverse();
    for (const tooth of teeth) {
      const target: AutoMovieVector3Tuple = tooth.jaw === "lower" ? lower : upper;
      const width: number = tooth.name.includes(".left.") ? -3 : 3;
      tooth.neck = V.sub(
        V.add(target, [0, -0.6 * side * width, 0.8 * width]),
        V.scale(tooth.axis, tooth.crown.height),
      );
    }
    const jaw: IHumanJawRig = deriveRegisteredHumanJaw({ teeth }, input);
    const prepared: Pick<IAutoMovieHumanPreparedSkin, "jaw"> = { jaw: jaw.registration!.metric };
    const { flexion }: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.readSeparation(prepared, input.head.mouthOpening);
    assert.ok(Math.abs(flexion * Math.PI / 180 - theta) < 1e-12);
    assert.ok(Math.abs(AutoMovieHumanJawPose.separation(prepared, 0) - V.distance(upper, lower)) < 1e-10);
    assert.equal(AutoMovieHumanJawPose.read(prepared, {}).flexion, 0);
    const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(createHumanSkinTubeFrames(), jaw);
    const resolved: IAutoMovieResolvedBone[] = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      rig.skeleton, rig.jointAxes, rig.restFrames,
    )({
      skeleton: rig.skeleton.id,
      root: null,
      joints: [{ bone: "jaw", flexion, abduction: 0, twist: 0 }],
    });
    const bone: IAutoMovieResolvedBone = resolved.find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === "jaw",
    )!;
    const { x, y, z, w }: IAutoMovieQuaternion = bone.worldRotation;
    const pivot: AutoMovieVector3Tuple = V.scale(jaw.pivot, 1000);
    function moved(site: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      return V.add(pivot, humanSkeletonMathRotate([x, y, z, w], V.sub(site, pivot)));
    }
    assert.ok(V.distance(moved(lower), end) < 1e-10);
    assert.ok(V.distance(moved(input.leftCondyle), point(8, -4, -45)) < 1e-10);
    assert.ok(V.distance(moved(input.rightCondyle), point(8, -4, 45)) < 1e-10);
    for (const opening of [10, 20, 36]) {
      const pose: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.readSeparation(prepared, opening);
      assert.ok(Math.abs(AutoMovieHumanJawPose.separation(prepared, pose.flexion) - opening) < 1e-10);
    }
    // The branch begins at the least distance and ends at the widest opening.
    const { metric } = jaw.registration!;
    for (const [asked, flexion] of [[1, Math.max(0, metric.phase) * 180 / Math.PI], [1000, metric.flexionLimit]] as const) {
      const pose: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.readSeparation(prepared, asked);
      assert.ok(Math.abs(pose.flexion - flexion) < 1e-6, `${asked} mm: ${pose.flexion}`);
      assert.equal(pose.diagnostics?.length, 1);
    }
    const aside: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(prepared, { lateralExcursion: 1 });
    assert.equal(aside.jawLeft, 0);
    assert.equal(aside.diagnostics?.length, 1);
  }
});

test("viseme targets and playback agree at the registered range boundary", (): void => {
  const input: Registration = registration();
  const jaw: IHumanJawRig = deriveRegisteredHumanJaw(createHumanSkinTubeFace().mouth, input);
  const condyles: AutoMovieVector3Tuple =
    V.scale(V.add(input.leftCondyle, input.rightCondyle), 0.0005);
  const rig: IHumanDerivedSkinRig = deriveHumanSkinSkeleton(createHumanSkinTubeFrames(), jaw);
  // A quarter opening turn followed by a turn about the forward axis.
  // Both exceed the registered range. The midpoint translates independently.
  const s: number = Math.sin(0.1) * Math.SQRT1_2;
  const c: number = Math.cos(0.1) * Math.SQRT1_2;
  const rotation: AutoMovieQuaternionTuple = [s, s, -c, c];
  const midpoint: AutoMovieVector3Tuple = V.add(condyles, [0.003, -0.002, 0.001]);
  const translation: AutoMovieVector3Tuple =
    V.sub(midpoint, humanSkeletonMathRotate(rotation, condyles));
  const motions: IHumanJawRig.IMotion[] = deriveHumanVisemeJaws(
    jaw, (name: string): IHumanRigidMotion | null => name === "viseme_aa" ? { rotation, translation } : null,
  );
  const target: IHumanJawRig.IMotion = motions[0]!;
  assert.equal(target.flexion, jaw.flexionLimit);
  assert.equal(Math.abs(target.abduction) + Math.abs(target.twist), 0);
  const sample: IAutoMovieMotionSample = prepareHumanExpression(
    rig.skeleton, { visemeJoints: humanVisemeJoints(motions, [], [], new Map()) },
  )({
    pose: { skeleton: rig.skeleton.id, root: null, joints: [] },
    expression: null,
  }, { aa: 1 }).sample;
  const resolved: IAutoMovieResolvedBone[] = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    rig.skeleton, rig.jointAxes, rig.restFrames,
  )(sample.pose);
  const bone: IAutoMovieResolvedBone = resolved.find(
    (entry: IAutoMovieResolvedBone): boolean => entry.bone === "jaw",
  )!;
  const { x, y, z, w }: IAutoMovieQuaternion = bone.worldRotation;
  function moved(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return V.add(
      V.add(jaw.pivot, target.residual),
      humanSkeletonMathRotate([x, y, z, w], V.sub(point, jaw.pivot)),
    );
  }
  // At maximum opening, the physical midpoint reaches the recipient's
  // observed slide, independently of the mismatched donor displacement.
  assert.ok(V.distance(moved(condyles),[0.008, 1.536, 0]) < 1e-12);
  assert.ok(V.distance(moved(jaw.incisor), V.add(jaw.incisor, target.incisorShift)) < 1e-12);
});

test("refuses conflicting observations, impossible circles and missing named teeth", (): void => {
  const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const input: Registration = registration();
  input.head.mouthOpening = 54;
  assert.throws(() => deriveRegisteredHumanJaw(mouth, input), /observation/u);
  input.opening.separation = 54;
  input.opening.slide = [500, 0];
  assert.throws(() => deriveRegisteredHumanJaw(mouth, input), /in front/u);
  input.opening.slide = [0, 0];
  const incisor: IAutoMovieHumanToothPlacement = mouth.teeth.find(
    (t: IAutoMovieHumanToothPlacement): boolean => t.name === "upper.left.centralIncisor",
  )!;
  incisor.neck[1] += 120;
  assert.throws(() => deriveRegisteredHumanJaw(mouth, input), /rest separation/u);
  mouth.teeth.splice(mouth.teeth.indexOf(incisor), 1);
  assert.throws(() => deriveRegisteredHumanJaw(mouth, input), /upper.left.centralIncisor/u);
});

test("a lateral shift alone and a protrusion through the upper crown lack guidance", (): void => {
  const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const input: Registration = registration();
  const shift: IAutoMovieHumanPreparedSkinJaw.IExcursion = {
    rotation: [0, 0, 0, 1], slide: [0, 0, -9],
  };
  const aside = sidesOf(mouth, { ...input, lateral: { left: shift, right: { ...shift, slide: [0, 0, 9] } } });
  assert.deepEqual(aside.channels, ["jawLeft", "jawRight"]);
  assert.equal(aside.notes.length, 2);
  for (const note of aside.notes) assert.match(note, /without a turn about the condyle/u);
  for (const tooth of mouth.teeth) {
    if (!tooth.name.endsWith(".centralIncisor")) continue;
    const [x, y]: [number, number] = tooth.jaw === "upper" ? [100, 1518] : [98, 1520];
    tooth.neck = V.sub([x, y, tooth.neck[2]], V.scale(tooth.axis, tooth.crown.height));
  }
  const ahead = sidesOf(mouth, { ...input, protrusion: { ...shift, slide: [8.5, 0, 0] } });
  assert.deepEqual(ahead.channels, ["jawForward"]);
  assert.match(ahead.notes.join("\n"), /through the edge of the upper/u);
});

test("registered guidance turns about the working condyle", (): void => {
  const input: Registration = registration();
  const { mouth }: ReturnType<typeof createHumanSkinTubeFace> = createHumanSkinTubeFace();
  const left: IAutoMovieHumanToothPlacement = mouth.teeth.find(
    (t: IAutoMovieHumanToothPlacement): boolean => t.name === "lower.left.centralIncisor",
  )!;
  const reach: number = left.neck[0] + left.axis[0] * left.crown.height;
  // With a transverse incisal midline, a yaw about the working condyle
  // moves the edge by reach sin(t) + halfWidth (1 - cos(t)) to that side.
  const yaw: number = 0.09;
  const travel: number = reach * Math.sin(yaw) + 45 * (1 - Math.cos(yaw));
  input.head.mandibularLaterotrusion = travel;
  function excursion(sign: number): IAutoMovieHumanPreparedSkinJaw.IExcursion {
    return {
      rotation: [0, sign * Math.sin(yaw / 2), 0, Math.cos(yaw / 2)],
      slide: [45 * Math.sin(yaw), 0, sign * 45 * (Math.cos(yaw) - 1)],
    };
  }
  input.lateral = { left: excursion(1), right: excursion(-1) };
  // The lower edge comes forward under the upper one, half a millimetre below
  // the line that would graze it. How steep that line is follows from the bite.
  // The meshes of the two edges each stop up to 0.23 mm from their placed tips.
  const cover: IAutoMovieHumanToothPlacement = mouth.teeth.find(
    (t: IAutoMovieHumanToothPlacement): boolean => t.name === "upper.left.centralIncisor",
  )!;
  const overjet: number = cover.neck[0] + cover.axis[0] * cover.crown.height - reach;
  const overbite: number = left.neck[1] + left.axis[1] * left.crown.height
    - cover.neck[1] - cover.axis[1] * cover.crown.height;
  assert.ok(overjet > 0 && overbite > 0);
  input.protrusion = { rotation: [0, 0, 0, 1], slide: [6, -6 * overbite / overjet - 0.5, 0] };
  const jaw: IHumanJawRig = deriveRegisteredHumanJaw(mouth, input);
  const prepared: Pick<IAutoMovieHumanPreparedSkin, "jaw"> = { jaw: jaw.registration!.metric };
  assert.equal(AutoMovieHumanJawPose.read(prepared, { lateralExcursion: travel }).jawLeft, 1);
  assert.equal(AutoMovieHumanJawPose.read(prepared, { lateralExcursion: -travel }).jawRight, 1);
  assert.equal(AutoMovieHumanJawPose.read(prepared, { protrusion: 6 }).jawForward, 1);
  const both: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(
    prepared, { protrusion: 6, lateralExcursion: travel },
  );
  assert.deepEqual([both.flexion, both.jawForward, both.jawLeft, both.jawRight], [0, 0.5, 0.5, 0]);
  assert.match(both.diagnostics![0]!.detail, /50 percent/u);
  // Halfway forward and halfway aside lies between two observed places.
  const mixed: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(
    prepared, { protrusion: 3, lateralExcursion: travel / 2 },
  );
  assert.ok(Math.abs(mixed.jawForward - 0.5) < 1e-12);
  assert.ok(Math.abs(mixed.jawLeft - 0.5) < 1e-12);
  const open: IAutoMovieHumanJawArticulation = AutoMovieHumanJawPose.read(
    prepared, { opening: prepared.jaw.reach / 10, lateralExcursion: travel / 2 },
  );
  assert.ok(open.flexion > 0 && Math.abs(open.jawLeft - 0.5) < 1e-12);
  // Every guided channel carries the incisor by its own turn and residual.
  const lever: AutoMovieVector3Tuple = V.sub(jaw.incisor, jaw.pivot);
  for (const channel of jaw.channels) {
    const delta: AutoMovieVector3Tuple = V.add(
      V.sub(humanSkeletonMathRotate(channel.rotation, lever), lever),
      channel.residual,
    );
    assert.ok(V.distance(delta, channel.incisorShift) < 1e-12);
  }
  // A viseme keeps its opening and leaves no donor slide behind.
  const spoken: IHumanJawRig.IMotion = deriveHumanVisemeJaws(
    jaw, (name: string): IHumanRigidMotion | null => name === "viseme_aa"
      ? { rotation: [0, 0, -Math.sin(0.1), Math.cos(0.1)], translation: [0.02, 0, 0.01] } : null,
  )[0]!;
  assert.ok(V.norm(spoken.incisorShift) > 0);
  assert.ok(V.norm(spoken.residual) < 1e-12);
});

import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import { assert, describe, it } from "vitest";

import { preparePairs } from "../audit/preparePairs";
import type { IRig } from "../performance/retainedRigs";
import { measureSwivelOffsetDegrees } from "./measureSwivelOffsetDegrees";
import { prepareArmRomInequalities } from "./prepareArmRomInequalities";
import { rotateSwivelPole } from "./rotateSwivelPole";
import { solveArmSwivelConstraint } from "./solveArmSwivelConstraint";

function makeRig(): { rig: IRig; owner: Reader.ISubject; row: Reader.IAction } {
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return {
      bone,
      parent,
      rest: { ...Transform.identity(), translation: { x, y, z: 0 } },
      constraint: null,
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "swivel-test",
    bones: [
      bone("hips", null, 0, 0.9),
      bone("chest", "hips", 0, 0.4),
      bone("rightUpperArm", "chest", -0.2, 0.1),
      bone("rightLowerArm", "rightUpperArm", -0.3, 0),
      bone("rightHand", "rightLowerArm", -0.28, 0),
    ],
  };
  const resolveRaw = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const resolve = (pose: IAutoMoviePose) => K.indexResolvedBones(resolveRaw(pose));
  const pose: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: [
      { bone: "rightUpperArm", flexion: 30, abduction: 25, twist: 0 },
      { bone: "rightLowerArm", flexion: 45, abduction: 0, twist: 0 },
    ],
  };
  const bones = resolve(pose);
  const geometry = {
    segments: [
      {
        bone: "chest",
        shapes: [{
          id: "chest-0",
          material: "skin",
          kind: "capsule" as const,
          radius: 0.12,
          halfLength: 0.14,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
        }],
      },
      {
        bone: "rightUpperArm",
        shapes: [{
          id: "upper-0",
          material: "skin",
          kind: "capsule" as const,
          radius: 0.04,
          halfLength: 0.12,
          transform: { position: { x: -0.15, y: 0, z: 0 }, rotation: Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90) },
        }],
      },
      {
        bone: "rightLowerArm",
        shapes: [{
          id: "lower-0",
          material: "skin",
          kind: "capsule" as const,
          radius: 0.035,
          halfLength: 0.11,
          transform: { position: { x: -0.14, y: 0, z: 0 }, rotation: Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90) },
        }],
      },
    ],
    joints: [
      { parent: "hips", child: "chest" },
      { parent: "chest", child: "rightUpperArm" },
      { parent: "rightUpperArm", child: "rightLowerArm" },
      { parent: "rightLowerArm", child: "rightHand" },
    ],
  };
  const rig: IRig = {
    human: true,
    skeleton,
    sites: new Map(),
    parents: new Map(skeleton.bones.map(({ bone: b, parent }) => [b, parent])),
    geometry,
    resolve,
  };
  const owner: Reader.ISubject = {
    id: "actor",
    root: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
    bones,
    motion: { pose, expression: null },
    placement: null,
    frames: [],
    clinical: null,
    polygon: null,
    velocity: null,
    angularVelocity: null,
    limbs: [],
    travel: [],
    layers: [],
    coverage: null,
    surfaces: [],
    bindings: [],
  };
  const row: Reader.IAction = {
    performer: "actor",
    action: "reach",
    program: "reach",
    occurrence: { root: "reach", path: [], iterations: [] },
    role: null,
    overlay: null,
    entry: 0,
    interval: { start: 0, end: 2 },
    entryBase: "standing",
    exitBase: "standing",
    defaults: [],
    variations: [],
    requested: undefined,
    decisive: 0.5,
    events: [],
    instants: [],
  };
  return { rig, owner, row };
}

describe("solveArmSwivelConstraint", () => {
  it("accepts a clean arm pose on Stage A fast path with 0 LM iterations and reports infeasible witness beyond reach", () => {
    const { rig, owner, row } = makeRig();
    const hand = owner.bones![Index.rightHand]!;
    const currentWrist: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));

    const fast = solveArmSwivelConstraint({
      rig,
      row,
      side: "right",
      keys: [{
        instant: { filmSecond: 0 },
        owner,
        wrist: () => ({ success: true, value: currentWrist }),
      }],
    });
    assert.equal(fast.success, true, fast.success ? "" : JSON.stringify(fast.errors));
    if (!fast.success) return;
    assert.equal(fast.value.swivelDegrees, 0);
    assert.equal(fast.value.lmIterations, 0);

    const unreachable: Frame = {
      position: V.add(currentWrist.position, { x: 0, y: 0, z: 2.5 }),
      rotation: currentWrist.rotation,
    };
    const refused = solveArmSwivelConstraint({
      rig,
      row,
      side: "right",
      keys: [{
        instant: { filmSecond: 0 },
        owner,
        wrist: () => ({ success: true, value: unreachable }),
      }],
    });
    assert.equal(refused.success, false);
    if (refused.success) return;
    assert.equal(refused.errors[0]?.termination, "infeasible");
    assert.ok((refused.errors[0]?.witness?.signedSlack ?? 0) < 0);
  });

  it("rotates the elbow swivel to clear a counterpart obstacle placed on the default bend plane", () => {
    const { rig, owner, row } = makeRig();
    const hand = owner.bones![Index.rightHand]!;
    const el = owner.bones![Index.rightLowerArm]!;
    const elWorld = Rigid.preparePoint(owner.root)(el.worldPosition);
    const targetWrist: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
    const obstacleGeometry = {
      segments: [{
        bone: "obstacle",
        shapes: [{
          id: "obs-0",
          material: "solid",
          kind: "sphere" as const,
          radius: 0.10,
          transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
        }],
      }],
      joints: [],
    };
    const obstacleFrames = new Map<string, Frame>([
      ["obstacle", { position: elWorld, rotation: Q.identity() }],
    ]);
    const solved = solveArmSwivelConstraint({
      rig,
      row,
      side: "right",
      keys: [{
        instant: { filmSecond: 0.5 },
        owner,
        wrist: () => ({ success: true, value: targetWrist }),
        counterpart: { geometry: obstacleGeometry, frames: obstacleFrames },
      }],
    });
    assert.equal(solved.success, true, solved.success ? "" : JSON.stringify(solved.errors));
    if (!solved.success) return;
    assert.ok(Math.abs(solved.value.swivelDegrees) > 1);
    const armGeo = { ...rig.geometry!, segments: rig.geometry!.segments.filter((s) => s.bone.startsWith("right")) };
    const cp = preparePairs(armGeo, obstacleGeometry);
    const toWorld = Rigid.prepareCompose(owner.root);
    const armFrames = new Map<string, Frame>();
    for (const s of armGeo.segments) {
      const b = solved.value.keyPoses[0]!.bones[Index[s.bone as keyof typeof Index]];
      if (b) armFrames.set(s.bone, toWorld(Rigid.bone(b)));
    }
    const hit = cp(armFrames, obstacleFrames);
    assert.ok((hit?.depth ?? 0) <= Film.FILM_SELF - Film.FILM_REFINEMENT);
  });

  it("takes the least swivel both keys admit, also within an arc about the pole that is narrower than the sampling", () => {
    const { rig, owner, row } = makeRig();
    const free = { min: -180, max: 180 };
    const constraint = { flexion: free, abduction: free, twist: { min: -8, max: 8 } };
    const skeleton: IAutoMovieSkeleton = { ...rig.skeleton!, bones: rig.skeleton!.bones.map((item) =>
      item.bone === "rightUpperArm" ? { ...item, constraint } : item) };
    const wrist: Frame = Rigid.bone(owner.bones![Index.rightHand]!);
    const elbow = owner.bones![Index.rightLowerArm]!.worldPosition;
    const run = (keys: readonly boolean[], offset: number) => solveArmSwivelConstraint({
      rig: { ...rig, skeleton }, row, side: "right",
      keys: keys.map((blocked, i) => ({
        instant: { filmSecond: i / 2 }, owner, wrist: () => ({ success: true, value: { position: wrist.position } }),
        ...(blocked ? { counterpart: {
          geometry: { segments: [{ bone: "obstacle", shapes: [{ id: "obstacle", material: "solid", kind: "sphere" as const,
            radius: 0.05, transform: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() } }] }], joints: [] },
          frames: new Map([["obstacle", { position: V.add(elbow, { x: 0, y: offset, z: 0 }), rotation: Q.identity() }]]),
        } } : {}),
      })),
    });
    const clear = run([false, false], 0);
    assert.ok(clear.success && clear.value.swivelDegrees === 0);
    for (const keys of [[true, false], [false, true]]) {
      const turned = run(keys, -0.07);
      assert.ok(turned.success, JSON.stringify(turned));
      assert.ok(Math.abs(turned.value.swivelDegrees) > 1 && Math.abs(turned.value.swivelDegrees) < 15,
        `${turned.value.swivelDegrees}`);
    }
  });

  it("rotates the elbow pole smoothly without singularities across overhead, downward, forward, and lateral reaches (stereographic SEW)", () => {
    const { owner } = makeRig();
    const sh = owner.bones![Index.rightUpperArm]!.worldPosition;
    const directions = [
      { x: 0, y: 0.45, z: 0 },     // overhead (+Y)
      { x: 0, y: -0.45, z: 0 },    // downward (-Y)
      { x: 0, y: 0, z: 0.45 },     // forward (+Z)
      { x: -0.45, y: 0, z: 0 },    // lateral (-X)
    ];
    for (const d of directions) {
      const wrist = V.add(sh, d);
      const chord = V.normalize(V.subtract(wrist, sh));
      const p0 = rotateSwivelPole(owner, "right", wrist, 15);
      const p1 = rotateSwivelPole(owner, "right", wrist, 105);
      assert.ok(p0 && p1);
      const v0 = V.subtract(p0, sh);
      const v1 = V.subtract(p1, sh);
      // Pole direction must stay orthogonal to the shoulder-wrist chord and advance by 90 deg.
      assert.ok(Math.abs(V.dot(V.normalize(v0), chord)) < 1e-6);
      assert.ok(Math.abs(V.dot(V.normalize(v1), chord)) < 1e-6);
      assert.ok(Math.abs(V.dot(V.normalize(v0), V.normalize(v1))) < 1e-6);
      const measured0 = measureSwivelOffsetDegrees(owner, "right", wrist, p0);
      const measured1 = measureSwivelOffsetDegrees(owner, "right", wrist, p1);
      assert.ok(measured0 !== undefined && Math.abs(measured0 - 15) < 1e-4, `got ${measured0}`);
      assert.ok(measured1 !== undefined && Math.abs(measured1 - 105) < 1e-4, `got ${measured1}`);
    }
  });

  it("emits signed swing-twist cone inequalities for swingTwist-gated shoulders", () => {
    const { rig, owner } = makeRig();
    const rom = prepareArmRomInequalities(rig.skeleton!, "right", 0.6);
    assert.equal(rom.count, 8);
    const neutralOut: number[] = [];
    rom.append(owner.motion!.pose, owner.bones!, neutralOut);
    assert.equal(neutralOut.length, 8);
    // Neutral standing pose lies strictly inside the shoulder swing-twist cone.
    assert.ok(neutralOut[0]! < 0, `expected negative swing margin, got ${neutralOut[0]}`);
    assert.ok(neutralOut[1]! < 0, `expected negative twist margin, got ${neutralOut[1]}`);
    // Extreme backward shoulder extension violates the swing cone positively.
    const extremePose = {
      ...owner.motion!.pose,
      joints: [
        ...owner.motion!.pose.joints.filter((j) => j.bone !== "rightUpperArm"),
        { bone: "rightUpperArm" as const, flexion: -140, abduction: 0, twist: 0 },
      ],
    };
    const extremeBones = rig.resolve!(extremePose);
    const extremeOut: number[] = [];
    rom.append(extremePose, extremeBones, extremeOut);
    assert.ok(extremeOut[0]! > 0, `expected positive swing violation at -140 deg extension, got ${extremeOut[0]}`);
  });
});

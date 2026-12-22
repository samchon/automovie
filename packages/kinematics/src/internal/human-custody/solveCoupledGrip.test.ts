import {
  AutoMovieGeometryBoneIndex as Index,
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

import type { IRig } from "../performance/retainedRigs";
import { solveCoupledGrip } from "./solveCoupledGrip";

function makeRig(): { rig: IRig; owner: Reader.ISubject } {
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number): IAutoMovieBone {
    return {
      bone,
      parent,
      rest: { ...Transform.identity(), translation: { x, y, z: 0 } },
      constraint: null,
    };
  }
  const skeleton: IAutoMovieSkeleton = {
    id: "coupled-grip-test",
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
  const rig: IRig = {
    human: true,
    skeleton,
    sites: new Map(),
    parents: new Map(skeleton.bones.map(({ bone: b, parent }) => [b, parent])),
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
  return { rig, owner };
}

describe("solveCoupledGrip", () => {
  it("admits a closed-form Stage-0 seed with 0 LM iterations and deterministic cold/warm output", () => {
    const { rig, owner } = makeRig();
    const hand = owner.bones![Index.rightHand]!;
    const grip: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
    const handleWorld: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
    const baseHandle: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

    const run = () => solveCoupledGrip({
      rig,
      side: "right",
      action: "pickUp",
      grip,
      handle: baseHandle,
      manifold: { kind: "fixed" },
      keys: [{
        time: 0.4,
        actor: owner,
        place: Rigid.prepareCompose(handleWorld),
      }],
      liftKeyCount: 1,
      stage0Seeds: [baseHandle],
      checkSelfCollision: false,
    });
    const cold = run();
    const warm = run();
    assert.equal(cold.status, "admitted");
    assert.equal(warm.status, "admitted");
    if (cold.status !== "admitted" || warm.status !== "admitted") return;
    assert.equal(cold.lmIterations, 0);
    assert.deepEqual(cold.handle, warm.handle);
    assert.deepEqual(cold.poses, warm.poses);
  });

  it("returns typed G2 witness and undecided termination for an unreachable handle", () => {
    const { rig, owner } = makeRig();
    const hand = owner.bones![Index.rightHand]!;
    const grip: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
    const handleWorld: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
    const farWorld: Frame = {
      position: V.add(handleWorld.position, { x: 0, y: 0, z: 2.5 }),
      rotation: handleWorld.rotation,
    };
    const res = solveCoupledGrip({
      rig,
      side: "right",
      action: "pickUp",
      grip,
      handle: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
      manifold: { kind: "round", diameter: 0.03, includeAxial: false },
      keys: [{
        time: 0.5,
        actor: owner,
        place: Rigid.prepareCompose(farWorld),
      }],
      liftKeyCount: 1,
      checkSelfCollision: false,
    });
    assert.equal(res.status, "undecided");
    if (res.status !== "undecided") return;
    assert.ok((res.witness.signedSlack ?? 0) < 0);
    assert.ok(res.witness.filmSecond === 0.5);
  });

  it("solves a rotated ball attachment via Ceres SO(3) manifold retraction without gimbal lock", () => {
    const { rig, owner } = makeRig();
    const hand = owner.bones![Index.rightHand]!;
    const grip: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
    const handleWorld: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
    const tiltedSeed = Q.prepareAxisAngle({ x: 1, y: 1, z: 0 })(135);
    const res = solveCoupledGrip({
      rig,
      side: "right",
      action: "pickUp",
      grip,
      handle: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
      manifold: { kind: "ball", seedRotation: tiltedSeed },
      keys: [{
        time: 0.4,
        actor: owner,
        place: Rigid.prepareCompose(handleWorld),
      }],
      liftKeyCount: 1,
      checkSelfCollision: false,
    });
    assert.equal(res.status, "admitted");
    if (res.status !== "admitted") return;
    const q = res.handle.rotation;
    assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) < 1e-9);
  });

  it("decouples carrySocket elbow swivel from pickup lift swivel", () => {
    const { rig, owner } = makeRig();
    const hand = owner.bones![Index.rightHand]!;
    const grip: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
    const liftWorld: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(hand));
    const carryPose: IAutoMoviePose = {
      skeleton: rig.skeleton!.id,
      root: null,
      joints: [
        { bone: "rightUpperArm", flexion: 0, abduction: 25, twist: 0 },
        { bone: "rightLowerArm", flexion: 90, abduction: 0, twist: 0 },
      ],
    };
    const carryBones = rig.resolve!(carryPose);
    const carryWorld: Frame = Rigid.prepareCompose(owner.root)(Rigid.bone(carryBones[Index.rightHand]!));
    const res = solveCoupledGrip({
      rig,
      side: "right",
      action: "pickUp",
      grip,
      handle: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
      manifold: { kind: "fixed" },
      keys: [
        { time: 0.5, actor: owner, place: Rigid.prepareCompose(liftWorld) },
        { time: 0.9, actor: owner, place: Rigid.prepareCompose(carryWorld), carrySocket: carryWorld },
      ],
      liftKeyCount: 2,
      checkSelfCollision: false,
    });
    assert.equal(res.status, "admitted");
    if (res.status !== "admitted") return;
    assert.equal(res.poses.length, 2);
  });
});

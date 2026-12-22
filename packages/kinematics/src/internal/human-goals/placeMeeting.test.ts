import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import { placeMeeting } from "./placeMeeting";

const IDENTITY = Q.identity();
const YAW_180 = { x: 0, y: 1, z: 0, w: 0 };

function makeRig(
  clavicleLen: number,
  abdMin: number,
  abdMax: number,
  armSpan: number,
): IRig {
  const upper = armSpan / 2;
  const lower = armSpan / 2;
  const shoulderY = 1.48;
  const collarX = -0.04;
  const upperX = collarX - clavicleLen;
  const skeleton: IAutoMovieSkeleton = {
    id: "clavicle-test",
    bones: [
      { bone: "hips", parent: null, constraint: null, rest: { ...Transform.identity(), translation: { x: 0, y: 0.90, z: 0 } } },
      {
        bone: "rightShoulder",
        parent: "hips",
        constraint: {
          flexion: { min: -15, max: 30 },
          abduction: { min: abdMin, max: abdMax },
          twist: { min: 0, max: 0 },
        },
        rest: { ...Transform.identity(), translation: { x: collarX, y: shoulderY, z: 0 } },
      },
      { bone: "rightUpperArm", parent: "rightShoulder", constraint: null, rest: { ...Transform.identity(), translation: { x: upperX, y: shoulderY, z: 0 } } },
      { bone: "rightLowerArm", parent: "rightUpperArm", constraint: null, rest: { ...Transform.identity(), translation: { x: upperX, y: shoulderY - upper, z: 0 } } },
      { bone: "rightHand", parent: "rightLowerArm", constraint: null, rest: { ...Transform.identity(), translation: { x: upperX, y: shoulderY - upper - lower, z: 0 } } },
    ],
  };

  function resolve(pose: IAutoMoviePose): IAutoMovieResolvedBone[] {
    const collarPose = pose.joints.find((j) => j.bone === "rightShoulder");
    const flex = (collarPose?.flexion ?? 0) * Q.DEG2RAD;
    const abd = (collarPose?.abduction ?? 0) * Q.DEG2RAD;
    // Rotate clavicle vector (-clavicleLen, 0, 0) by abduction (elevation/depression) and flexion (protraction).
    const dx = -clavicleLen * Math.cos(abd) * Math.cos(flex);
    const dy = clavicleLen * Math.sin(abd);
    const dz = clavicleLen * Math.cos(abd) * Math.sin(flex);
    const shPos = { x: collarX + dx, y: shoulderY + dy, z: dz };
    const bones: IAutoMovieResolvedBone[] = [];
    for (const item of skeleton.bones) {
      let pos = item.rest.translation;
      if (item.bone === "rightUpperArm") pos = shPos;
      else if (item.bone === "rightLowerArm") pos = { x: shPos.x, y: shPos.y - upper, z: shPos.z };
      else if (item.bone === "rightHand") pos = { x: shPos.x, y: shPos.y - upper - lower, z: shPos.z };
      bones[Index[item.bone]] = {
        bone: item.bone,
        worldPosition: pos,
        localRotation: IDENTITY,
        worldRotation: IDENTITY,
      };
    }
    return bones;
  }

  return {
    skeleton,
    human: true,
    parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent] as const)),
    sites: new Map([
      ["palmRight", { bone: "rightHand", frame: { position: { x: 0, y: 0, z: 0.04 }, rotation: IDENTITY } }],
    ]),
    resolve,
  };
}

function makeActor(id: string, root: Frame, rig: IRig): Reader.ISubject {
  return {
    id,
    root,
    bones: rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] }),
    frames: [],
    motion: { pose: { skeleton: rig.skeleton!.id, root: null, joints: [] }, expression: null },
    placement: null,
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
}

test("placeMeeting lifts lowFive when desired hip height exceeds actual clavicle ROM despite lying inside the unconstrained clavicle sphere", () => {
  // Clavicle length 0.14 m, armSpan 0.596 m, desiredY = 0.90 m (hip).
  // At separation 0.65 m, desiredY is ~0.06 m outside bare armSpan (inside 0.596 + 0.14 = 0.736 m sphere),
  // but with abduction capped at [-10, 10] deg, max clavicle depression only gains ~0.024 m.
  const tightRig = makeRig(0.14, -10, 10, 0.596);
  const a = makeActor("a", { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, tightRig);
  const b = makeActor("b", { position: { x: -0.36, y: 0, z: 0.72 }, rotation: YAW_180 }, tightRig);
  const context: IGoalContext = {
    actors: new Set(["a", "b"]),
    rigs: new Map([["a", tightRig], ["b", tightRig]]),
    props: { declarations: [], sites: new Map() },
    terminal: 2,
    base: (id) => (id === "a" ? a : b),
    declarations: new Map(),
    driven: new Map(),
  };
  const roles = [
    { name: "initiator", subject: "a", side: "right" as const },
    { name: "responder", subject: "b", side: "right" as const },
  ] as const;

  const lifted = placeMeeting(context, 1, { height: "hip", facing: "up" }, roles[0], roles[1]);
  assert.ok(lifted, "meeting falls back to reachable vertical height");
  const [frame, rotA] = lifted;
  assert.ok(frame.position.y > 0.90 + 0.01, `expected lifted y > 0.91 m, got ${frame.position.y}`);
  // Verify the placed wrist lies inside a's bare arm span without exceeding clavicle ROM.
  const palm = tightRig.sites.get("palmRight")!.frame;
  const wristA = V.subtract(frame.position, Q.rotateVector(rotA, palm.position));
  const shA = a.bones![Index.rightUpperArm]!.worldPosition;
  assert.ok(V.distance(shA, wristA) <= 0.596 + 1e-6);

  // With generous clavicle depression ([-45, 45] deg), the same desired hip height IS reachable and preserved.
  const wideRig = makeRig(0.14, -45, 45, 0.596);
  const aWide = makeActor("a", { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, wideRig);
  const bWide = makeActor("b", { position: { x: -0.36, y: 0, z: 0.72 }, rotation: YAW_180 }, wideRig);
  const wideCtx: IGoalContext = {
    ...context,
    rigs: new Map([["a", wideRig], ["b", wideRig]]),
    base: (id) => (id === "a" ? aWide : bWide),
  };
  const preserved = placeMeeting(wideCtx, 1, { height: "hip", facing: "up" }, roles[0], roles[1]);
  assert.ok(preserved, "meeting preserves desired hip height when declared clavicle ROM reaches it");
  assert.ok(Math.abs(preserved[0].position.y - 0.90) < 1e-6, `expected y = 0.90, got ${preserved[0].position.y}`);
});

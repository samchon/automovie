import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { braceVariations } from "./braceVariations";
import { prepareBrace } from "./prepareBrace";

const identity = Q.identity();
const unitScale = { x: 1, y: 1, z: 1 };

function braceRig(): IRig {
  const skeleton: IAutoMovieSkeleton = {
    id: "human",
    bones: [
      { bone: "hips", parent: null, rest: { translation: { x: 0, y: 0.92, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "spine", parent: "hips", rest: { translation: { x: 0, y: 0.14, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "chest", parent: "spine", rest: { translation: { x: 0, y: 0.18, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "leftUpperArm", parent: "chest", rest: { translation: { x: 0.18, y: 0.14, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "leftLowerArm", parent: "leftUpperArm", rest: { translation: { x: 0.28, y: 0, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "rightUpperArm", parent: "chest", rest: { translation: { x: -0.18, y: 0.14, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "rightLowerArm", parent: "rightUpperArm", rest: { translation: { x: -0.28, y: 0, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "leftUpperLeg", parent: "hips", rest: { translation: { x: 0.1, y: 0, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "leftLowerLeg", parent: "leftUpperLeg", rest: { translation: { x: 0, y: -0.44, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "leftFoot", parent: "leftLowerLeg", rest: { translation: { x: 0, y: -0.42, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "rightUpperLeg", parent: "hips", rest: { translation: { x: -0.1, y: 0, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "rightLowerLeg", parent: "rightUpperLeg", rest: { translation: { x: 0, y: -0.44, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
      { bone: "rightFoot", parent: "rightLowerLeg", rest: { translation: { x: 0, y: -0.42, z: 0 }, rotation: identity, scale: unitScale }, constraint: null },
    ],
  };
  const resolveRaw = K.prepareResolvePose(skeleton);
  const resolve = (pose: Parameters<typeof resolveRaw>[0]) => K.indexResolvedBones(resolveRaw(pose));
  return {
    human: true,
    skeleton,
    resolve,
    parents: new Map(skeleton.bones.map((b) => [b.bone, b.parent])),
    sites: new Map(),
  };
}

test("prepareBrace keeps the front foot fixed and staggers the rear foot by brace.stagger leg lengths", () => {
  const rig = braceRig();
  const root: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
  const variations = braceVariations(
    () => "sha256:8000000000000000",
    "a",
    "brace",
    { root: "brace", path: [], iterations: [] },
    undefined,
    undefined,
  );
  const stagger = variations.find((v) => v.key === "brace.stagger")!.value;
  const part: Extract<IHumanAction.Part, { type: "brace" }> = {
    type: "brace",
    props: { time: "set", kind: "impact" },
    anticipation: {},
  };
  const action: IHumanAction = {
    row: {
      performer: "a",
      action: "brace",
      program: "brace",
      occurrence: { root: "brace", path: [], iterations: [] },
      role: null,
      overlay: null,
      entry: 0,
      interval: { start: 0, end: 1.5 },
      entryBase: "standing",
      exitBase: "standing",
      defaults: [],
      variations,
      requested: undefined,
      decisive: 0.5,
      instants: [
        { name: "prepare", filmSecond: 0 },
        { name: "set", filmSecond: 0.5 },
        { name: "end", filmSecond: 1.5 },
      ],
      events: [],
    },
    parts: [part],
  };
  const result = prepareBrace(action, part, rig, root, []);
  assert.equal(result.success, true);
  const track = result.value!;
  const startPose = track.at(0, false);
  const setPose = track.at(0.5, false);
  const bones = rig.resolve!({ skeleton: "human", root: null, joints: [] });
  const legLength = V.distance(bones[Index.rightUpperLeg]!.worldPosition, bones[Index.rightLowerLeg]!.worldPosition)
    + V.distance(bones[Index.rightLowerLeg]!.worldPosition, bones[Index.rightFoot]!.worldPosition);
  assert.ok(V.distance(setPose.limbs.leftLeg!.point, startPose.limbs.leftLeg!.point) < 1e-12);
  assert.ok(Math.abs((startPose.limbs.rightLeg!.point.z - setPose.limbs.rightLeg!.point.z) - stagger * legLength) < 1e-12);
  assert.ok(track.contacts.some((c) => c.part === "leftFoot" && c.kind === "plant" && c.start <= 0.25 && c.end >= 0.25));
  assert.ok(!track.contacts.some((c) => c.part === "rightFoot" && c.kind === "plant" && c.start <= 0.25 && c.end >= 0.25));
  assert.ok(track.contacts.some((c) => c.part === "rightFoot" && c.kind === "plant" && c.start <= 0.5 && c.end >= 0.5));
  const pad = { frame: root } as unknown as NonNullable<typeof part.props.palms>["left"];
  const refused = prepareBrace(action, { ...part, props: { ...part.props, palms: { left: pad, right: pad } } }, rig, root, []);
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors[0]!.segments, ["props", "palms"]);
});

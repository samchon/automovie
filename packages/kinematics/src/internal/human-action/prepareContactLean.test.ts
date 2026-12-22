import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMovieMotionFrameTarget,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareForceClock } from "../human-force/prepareForceClock";
import type { IClockFacts } from "../performance/IClockFacts";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { prepareContactLean } from "./prepareContactLean";

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  y: number,
  x: number = 0,
): IAutoMovieBone {
  return { bone: name, parent, rest: { ...Transform.identity(), translation: { x, y, z: 0 } }, constraint: null };
}

const skeleton: IAutoMovieSkeleton = {
  id: "body",
  bones: [
    bone("hips", null, 1),
    bone("spine", "hips", 0.1),
    bone("chest", "spine", 0.2),
    bone("leftUpperLeg", "hips", -0.1, 0.1),
    bone("rightUpperLeg", "hips", -0.1, -0.1),
    bone("leftLowerLeg", "leftUpperLeg", -0.4),
    bone("rightLowerLeg", "rightUpperLeg", -0.4),
    bone("leftFoot", "leftLowerLeg", -0.4),
    bone("rightFoot", "rightLowerLeg", -0.4),
  ],
};
const solve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
const rig: IRig = {
  human: true,
  skeleton,
  resolve: (pose) => K.indexResolvedBones(solve(pose)),
  sites: new Map(),
  parents: new Map(skeleton.bones.map(({ bone: b, parent }) => [b, parent])),
};
const root = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const initialBones = rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] });

function leanAction(target: IAutoMovieMotionFrameTarget): IHumanAction {
  return {
    parts: [{
      type: "trunkLean",
      props: {
        start: "start",
        end: "end",
        share: "hips",
        angle: 10,
        shift: 0.04,
        rise: { start: "start", end: "peak" },
        fall: { start: "release", end: "end" },
        toward: { type: "target", target, away: true },
      },
    }],
    row: {
      action: "react",
      performer: "a",
      program: "react",
      occurrence: { root: "react", path: [], iterations: [] },
      role: null,
      overlay: null,
      entry: 0,
      interval: { start: 0, end: 3 },
      entryBase: "standing",
      exitBase: "standing",
      defaults: [],
      variations: [],
      requested: undefined,
      instants: ["start", "peak", "release", "end"].map((name, i) => ({ name, filmSecond: i })),
      events: [],
      decisive: 1,
    },
  };
}

test("prepareContactLean admits world points and zero-offset world patches without a partner", () => {
  const worldTarget: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: 0, y: 1, z: 1 }, rotation: root.rotation },
  };
  const zeroPatch: IAutoMovieMotionFrameTarget = {
    type: "surfacePatch",
    of: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 1 } },
    placement: { type: "offset", up: 0, out: 0 },
  };
  for (const target of [worldTarget, zeroPatch]) {
    const act = leanAction(target);
    const part = act.parts[0] as Extract<IHumanAction.Part, { type: "trunkLean" }>;
    const result = prepareContactLean(act, part, [act], rig, root, []);
    assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
    const sample = result.value.at(1, false);
    const world = Rigid.preparePoint(sample.root);
    // Hips pivot translates along -direction (away from +Z target) by shift = 0.04 m,
    // and chest leans further backward (-Z).
    const pivot = { x: 0, y: 0.9, z: 0 };
    assert.ok(Math.abs(world(pivot).z - (-0.04)) < 1e-12);
    assert.ok(world(initialBones[Index.chest]!.worldPosition).z < -0.04);
    for (const [key, idx] of [["leftLeg", Index.leftFoot], ["rightLeg", Index.rightFoot]] as const) {
      assert.ok(vclose(sample.limbs![key]!.point, initialBones[idx]!.worldPosition, 1e-12));
    }
  }
  const offsetPatch: IAutoMovieMotionFrameTarget = {
    type: "surfacePatch",
    of: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 1 } },
    placement: { type: "offset", up: 0.1, out: 0 },
  };
  const rejected = leanAction(offsetPatch);
  assert.equal(
    prepareContactLean(rejected, rejected.parts[0] as Extract<IHumanAction.Part, { type: "trunkLean" }>, [rejected], rig, root, []).success,
    false,
  );
  const onAxis = leanAction({ type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: root.rotation } });
  assert.equal(
    prepareContactLean(onAxis, onAxis.parts[0] as Extract<IHumanAction.Part, { type: "trunkLean" }>, [onAxis], rig, root, []).success,
    false,
  );
});

test("prepareForceClock resolves world push origins and refuses coupled partner sites or axial origins", () => {
  const facts: IClockFacts = {
    measures: [
      { actor: "a", name: "stature", value: 1.75 },
      { actor: "a", name: "heel", value: 0.06 },
      { actor: "a", name: "footLength", value: 0.26 },
      { actor: "a", name: "footBreadth", value: 0.1 },
    ],
    balances: [{
      actor: "a",
      mass: 75,
      center: { x: 0, y: 1, z: 0 },
      left: { x: 0.1, y: 0.08, z: 0 },
      right: { x: -0.1, y: 0.08, z: 0 },
    }],
    stations: [],
  };
  const fromWorld: Extract<IHumanAction.Part, { type: "answerForce" }> = {
    type: "answerForce",
    props: {
      start: "start",
      end: "end",
      push: {
        speed: 0.15,
        from: { type: "world", transform: { position: { x: 1, y: 1, z: 0 }, rotation: root.rotation } },
      },
    },
  };
  const fromPatch: Extract<IHumanAction.Part, { type: "answerForce" }> = {
    type: "answerForce",
    props: {
      start: "start",
      end: "end",
      push: {
        speed: 0.15,
        from: {
          type: "surfacePatch",
          of: { kind: "point", frame: "world", at: { x: 1, y: 1, z: 0 } },
          placement: { type: "offset", up: 0, out: 0 },
        },
      },
    },
  };
  for (const part of [fromWorld, fromPatch]) {
    const res = prepareForceClock(part, facts, "a", root, 0);
    assert.ok(res.success, res.success ? undefined : JSON.stringify(res.errors));
    assert.ok(res.value.span.branches.length > 0);
  }
  const coupled: Extract<IHumanAction.Part, { type: "answerForce" }> = {
    type: "answerForce",
    props: {
      start: "start",
      end: "end",
      push: { speed: 0.15, from: { type: "site", entity: "partner", site: "palmRight" } },
    },
  };
  assert.equal(prepareForceClock(coupled, facts, "a", root, 0).success, false);
  const axial: Extract<IHumanAction.Part, { type: "answerForce" }> = {
    type: "answerForce",
    props: {
      start: "start",
      end: "end",
      push: { speed: 0.15, from: { type: "world", transform: { position: { x: 0, y: 1.5, z: 0 }, rotation: root.rotation } } },
    },
  };
  assert.equal(prepareForceClock(axial, facts, "a", root, 0).success, false);
});

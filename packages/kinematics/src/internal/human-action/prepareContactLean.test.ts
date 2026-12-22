import { nclose, vclose } from "@automovie/config";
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
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { prepareContactLean } from "./prepareContactLean";

type Lean = Extract<IHumanAction.Part, { type: "trunkLean" }>;
type Place = Parameters<typeof prepareContactLean>[7];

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
const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const initialBones = rig.resolve!({ skeleton: skeleton.id, root: null, joints: [] });
// The middle of the hip joints, which the shift carries.
const pivot = { x: 0, y: 0.9, z: 0 };

function leanAction(target: IAutoMovieMotionFrameTarget, more: Partial<Lean["props"]> = {}, track?: "live"): IHumanAction {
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
        toward: { type: "target", target, away: true, ...(track && { track }) },
        ...more,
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
function lean(act: IHumanAction, place?: Place): ReturnType<typeof prepareContactLean> {
  return prepareContactLean(act, act.parts[0] as Lean, [act], rig, root, [], undefined, place);
}
function accepted(act: IHumanAction, place?: Place) {
  const result = lean(act, place);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
const world = (x: number, y: number, z: number): IAutoMovieMotionFrameTarget =>
  ({ type: "world", transform: { position: { x, y, z }, rotation: root.rotation } });

test("a lean away from a world point or a world patch keeps the feet and carries the hips", () => {
  const zeroPatch: IAutoMovieMotionFrameTarget = {
    type: "surfacePatch",
    of: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 1 } },
    placement: { type: "offset", up: 0, out: 0 },
  };
  for (const target of [world(0, 1, 1), zeroPatch]) {
    const sample = accepted(leanAction(target)).at(1, false);
    const read = Rigid.preparePoint(sample.root);
    assert.ok(nclose(read(pivot).z, -0.04, 1e-12));
    assert.ok(read(initialBones[Index.chest]!.worldPosition).z < -0.04);
    for (const [key, idx] of [["leftLeg", Index.leftFoot], ["rightLeg", Index.rightFoot]] as const)
      assert.ok(vclose(sample.limbs![key]!.point, initialBones[idx]!.worldPosition, 1e-12));
  }
  const offsetPatch: IAutoMovieMotionFrameTarget = {
    type: "surfacePatch",
    of: { kind: "point", frame: "world", at: { x: 0, y: 1, z: 1 } },
    placement: { type: "offset", up: 0.1, out: 0 },
  };
  assert.equal(lean(leanAction(offsetPatch)).success, false);
  assert.equal(lean(leanAction(world(0, 1, 0))).success, false);
});

test("a partner who touches nothing is the source at the opening, and through the lean where it is live", () => {
  const target: IAutoMovieMotionFrameTarget = { type: "root", entity: "b" };
  // The partner walks from the front to the left side within the hold.
  const place: Place = (id, _site, second) => id === "b"
    ? { position: second < 1.5 ? { x: 0, y: 0, z: 2 } : { x: 2, y: 0, z: 0 }, rotation: root.rotation } : undefined;
  const read = (act: IHumanAction, second: number) => Rigid.preparePoint(accepted(act, place).at(second, false).root)(pivot);
  assert.ok(vclose(V(read(leanAction(target), 2)), { x: 0, y: 0, z: -0.04 }, 1e-12));
  assert.ok(vclose(V(read(leanAction(target, {}, "live"), 1)), { x: 0, y: 0, z: -0.04 }, 1e-12));
  assert.ok(vclose(V(read(leanAction(target, {}, "live"), 2)), { x: -0.04, y: 0, z: 0 }, 1e-12));
  assert.equal(lean(leanAction(target)).success, false);
  /** The level part, since the hips also sink onto the legs. */
  function V(point: { x: number; y: number; z: number }) { return { ...point, y: 0 }; }
});

test("a recoil opens the lean at its angular speed and reaches the same peak", () => {
  const h: number = 1e-6;
  const track = accepted(leanAction(world(0, 1, 1), { recoil: 60 }));
  const turn = (second: number): number => 2 * Math.asin(track.at(second, false).root.rotation.x) * 180 / Math.PI;
  assert.ok(nclose(Math.abs(turn(h)) / h, 60, 1e-2));
  assert.ok(nclose(turn(1), -10, 1e-9));
  assert.ok(nclose(turn(2), -10, 1e-9));
  assert.ok(nclose(turn(3), 0, 1e-9));
  const rest = accepted(leanAction(world(0, 1, 1)));
  assert.ok(vclose(rest.at(0, false).angularVelocity!, { x: 0, y: 0, z: 0 }, 1e-12));
});

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieKeyframe,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { createRetargetContactRig } from "../test/engine/createRetargetContactRig";
import { retargetValidationFixture } from "../test/engine/retargetValidationFixture";
import type { IAutoMovieContactWindow } from "./IAutoMovieContactWindow";
import type { IContactSources } from "./IContactSources";
import { prepareContactSources } from "./prepareContactSources";
import { prepareEffectors } from "./prepareEffectors";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
function bone(name: string, parent: string | null, y: number, x: number = 0) {
  return { bone: name, parent, rest: { translation: { x, y, z: 0 }, rotation: identity, scale: unit }, constraint: null };
}
function skeleton(id: string, bones: ReturnType<typeof bone>[]) {
  return { id, bones } as never as IAutoMovieSkeleton;
}
const leg = (id: string) => skeleton(id, [bone("hips", null, 1), bone("leftUpperLeg", "hips", -0.1, 0.1), bone("leftLowerLeg", "leftUpperLeg", -0.45), bone("leftFoot", "leftLowerLeg", -0.45)]);

describe("prepareEffectors", () => {
  test("produces a hand only on covered keys and rebinds the ranges for each clip", (): void => {
    const rig: IAutoMovieSkeleton = createRetargetContactRig("source-rig", 1);
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(rig);
    const left: IAutoMovieContactWindow = {
      chain: { upper: "leftUpperArm", lower: "leftLowerArm", effector: "leftHand" },
      window: { start: 0.5, end: 0.5 },
    };
    const frames: IAutoMovieKeyframe[] =
      retargetValidationFixture.motion(20, [0, 0.25, 0.5, 0.75, 1]).keyframes;
    const prepared: AutoMovieHumanoidBone[][] = [];
    function bind(names: AutoMovieHumanoidBone[]): ReturnType<typeof prepareEffectors> {
      prepared.push(names);
      return prepareEffectors(rig, topology, {}, {}, names);
    }
    const hand: number = AutoMovieCoreBoneIndex.leftHand;
    function present(result: IContactSources): number[] {
      const indices: number[] = [];
      for (const [i, row] of result.points.entries())
        if (row[hand] !== undefined) indices.push(i);
      return indices;
    }
    const dense: ReturnType<typeof prepareEffectors> = prepareEffectors(
      rig, topology, {}, {}, ["leftHand"],
    );
    const denseIndices: number[] = [];
    for (const [i, frame] of frames.entries())
      if (dense(frame.pose)[hand] !== undefined) denseIndices.push(i);
    assert.deepEqual(denseIndices, [0, 1, 2, 3, 4]);
    const read: ReturnType<typeof prepareContactSources> = prepareContactSources([left], bind);
    assert.deepEqual(prepared, [[], ["leftHand"]]);
    assert.deepEqual(present(read(frames)), [2]);
    assert.deepEqual(present(read(retargetValidationFixture.motion(0, [0, 0.5, 1]).keyframes)), [1]);
    assert.deepEqual(present(read(frames)), [2]);
    assert.deepEqual(prepared, [[], ["leftHand"]]);
    const gap: IAutoMovieContactWindow = { ...left, window: { start: 0.3, end: 0.4 } };
    assert.deepEqual(present(prepareContactSources([gap], bind)(frames)), []);
    prepared.length = 0;
    const oneClip: ReturnType<typeof prepareContactSources> =
      prepareContactSources([gap], bind, "clip");
    assert.equal(prepared.length, 0);
    assert.deepEqual(present(oneClip(frames)), []);
    assert.deepEqual(prepared, [[]]);
    prepared.length = 0;
    assert.deepEqual(present(prepareContactSources([left], bind, "clip")(frames)), [2]);
    assert.deepEqual(prepared, [[], ["leftHand"]]);
    prepared.length = 0;
    const whole: IAutoMovieContactWindow = { ...left, window: { start: 0, end: 1 } };
    assert.deepEqual(present(prepareContactSources([whole], bind, "clip")(frames)), denseIndices);
    assert.deepEqual(prepared, [["leftHand"]]);
  });

  test("keeps each rig and window binding independent of later edits to its inputs", (): void => {
    const rig: IAutoMovieSkeleton = createRetargetContactRig("source-rig", 1);
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(rig);
    const frames: IAutoMovieKeyframe[] = retargetValidationFixture.motion(0, [0, 0.5, 1]).keyframes;
    const contact: IAutoMovieContactWindow = {
      chain: { upper: "leftUpperArm", lower: "leftLowerArm", effector: "leftHand" },
      window: { start: 0.5, end: 0.5 },
    };
    function bind(names: AutoMovieHumanoidBone[]): ReturnType<typeof prepareEffectors> {
      return prepareEffectors(rig, topology, {}, {}, names);
    }
    const original: ReturnType<typeof prepareContactSources> = prepareContactSources([contact], bind);
    const hand: number = AutoMovieCoreBoneIndex.leftHand;
    const bone: IAutoMovieSkeleton["bones"][number] | undefined = rig.bones.find(
      (entry: IAutoMovieSkeleton["bones"][number]): boolean => entry.bone === "leftHand",
    );
    assert.ok(bone);
    bone.rest.translation.y = -0.25;
    contact.window = { start: 1, end: 1 };
    const changed: ReturnType<typeof prepareContactSources> = prepareContactSources([contact], bind);
    const updated: IContactSources = changed(frames);
    assert.equal(updated.points[1]![hand], undefined);
    assert.ok(vclose(updated.points[2]![hand]!.worldPosition, { x: 0.25, y: 0.75, z: 0 }, 0));
    const earlier: IContactSources = original(frames);
    assert.ok(vclose(earlier.points[1]![hand]!.worldPosition, { x: 0.25, y: 0.5, z: 0 }, 0));
    assert.equal(earlier.points[2]![hand], undefined);
    frames[1]!.pose.joints[0]!.flexion = 90;
    assert.ok(vclose(original(frames).points[1]![hand]!.worldPosition, { x: 0.25, y: 1.5, z: -1 }, 1e-12));
  });

  test("matches dense FK on shared ancestors, overlapping hands and automatic feet", (): void => {
    const rig: IAutoMovieSkeleton = createRetargetContactRig("source-rig", 1);
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology(rig);
    const frames: IAutoMovieKeyframe[] =
      retargetValidationFixture.motion(30, [0, 0.25, 0.5, 0.75, 1]).keyframes;
    const windows: IAutoMovieContactWindow[] = [
      { chain: { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" }, window: null },
      { chain: { upper: "leftUpperArm", lower: "leftLowerArm", effector: "leftHand" }, window: { start: 0.5, end: 0.75 } },
      { chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" }, window: { start: 0.5, end: 1 } },
      { chain: { upper: "leftUpperArm", lower: "leftLowerArm", effector: "leftHand" }, window: { start: 0.25, end: 0.5 } },
    ];
    const names: AutoMovieHumanoidBone[] = ["leftFoot", "leftHand", "rightHand"];
    const dense: ReturnType<typeof prepareEffectors> = prepareEffectors(rig, topology, {}, {}, names);
    const sparse: IContactSources = prepareContactSources(
      [...windows, windows[1]!],
      (requested: AutoMovieHumanoidBone[]): ReturnType<typeof prepareEffectors> =>
        prepareEffectors(rig, topology, {}, {}, requested),
    )(frames);
    for (const [i, frame] of frames.entries()) {
      const all: ReturnType<typeof dense> = dense(frame.pose);
      for (const name of names) {
        const index: number = AutoMovieCoreBoneIndex[name];
        const point: ReturnType<typeof dense>[number] = sparse.points[i]![index];
        if ((name === "leftHand" && (i === 0 || i === 4)) || (name === "rightHand" && i < 2))
          assert.equal(point, undefined);
        else {
          assert.ok(point);
          assert.ok(vclose(point.worldPosition, all[index]!.worldPosition, 0));
        }
      }
    }
  });

  test("keeps only the requested bones' world positions, by bone index", () => {
    const s = leg("s");
    const read = prepareEffectors(s, indexSkeletonTopology(s), {}, {}, ["leftFoot"]);
    const points = read({ skeleton: "s", root: null, joints: [] });
    const present = points.flatMap((p, i) => (p === undefined ? [] : [i]));
    assert.equal(present.length, 1);
    const foot = points[present[0]!]!.worldPosition;
    assert.ok(Math.abs(foot.x - 0.1) < 1e-12 && Math.abs(foot.y - 0) < 1e-12);
  });
});

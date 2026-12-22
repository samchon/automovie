import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { ISupportInput } from "./ISupportInput";
import { lyingPatch } from "./lyingPatch";

test("the lying footprint excludes elevated points and a moving leg's descendants", () => {
  const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const skeleton: IAutoMovieSkeleton = { id: "lying", bones: [
    { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
    { bone: "rightUpperLeg", parent: "hips", constraint: null, rest: Transform.identity() },
    { bone: "rightLowerLeg", parent: "rightUpperLeg", constraint: null, rest: Transform.identity() },
  ] };
  const sphere = (x: number, y: number, z: number): IAutoMoviePhysicalShape => ({
    kind: "sphere", material: "test", id: String(x), radius: 0.125, transform: { ...root, position: { x, y, z } },
  });
  const rig: IRig = { sites: new Map(), parents: new Map(skeleton.bones.map(({ bone, parent }) => [bone, parent])),
    geometry: { joints: [], segments: [
      { bone: "hips", shapes: [sphere(-1, 0.125, 0), sphere(1, 0.125, 0), sphere(0, 0.125, 1), sphere(2, 1, 0)] },
      { bone: "rightLowerLeg", get shapes(): never { return assert.fail("moving surface read"); } },
    ] } };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const input: ISupportInput = {
    root, rig, bones: K.indexResolvedBones(resolve({ skeleton: skeleton.id, joints: [], root: null })),
    joints: [], times: new Map(), entry: [], end: 1, station: () => undefined,
    row: { action: "rest", performer: "a", program: "rest", occurrence: { root: "rest", path: ["rest"], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, entryBase: "lying", exitBase: "lying",
      defaults: [], variations: [], requested: undefined, events: [], decisive: null, instants: [] },
  };
  const patch = lyingPatch(input, new Set(["rightUpperLeg"]), 0);
  assert.equal(patch?.patch?.length, 3);
  assert.equal(patch?.clearance, 0);
  assert.equal(lyingPatch(input, new Set(["hips"]), 0), undefined);
});

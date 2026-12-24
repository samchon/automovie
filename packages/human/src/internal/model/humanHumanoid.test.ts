import assert from "node:assert/strict";

import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import { humanHumanoid } from "./humanHumanoid";
import { humanPolygonBind } from "./humanPolygonBind";
import { humanPolygonModules } from "./humanPolygonModules";

/** A single registered path with centres on the canonical left axis. */
function path(names: AutoMovieHumanJointName[]): IAutoMovieHumanSharedSkeleton {
  const rest: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  return {
    helpers: [],
    bones: names.map((bone, i) => ({
      bone, parent: names[i - 1] ?? null, rest, anatomicalToRest: rest, length: 1,
    })),
    centerlines: [{
      id: "path", region: names.includes("leftFoot") ? "foot" : names.includes("atlas") ? "neck" : "arm",
      side: names.includes("atlas") ? null : "left",
      stations: names.map((bone, i) => ({
        id: bone, joints: [bone], helpers: [], position: { x: i + 1, y: 0, z: 0 },
        tangent: { x: 1, y: 0, z: 0 }, transverse: { x: 0, y: 1, z: 0 },
      })),
    }],
  };
}

test("every joint of a figure states its range and its axes", () => {
  const { bones } = humanHumanoid(path(["hips", "spine", "chest", "leftUpperArm", "leftLowerArm"]), "figure").skeleton;
  assert.ok(bones.every(({ parent, constraint }) => (parent === null) === (constraint === null)));
  assert.ok(bones.every(({ axes }) => axes !== undefined));
});

test("unmapped centres retain offsets and the toes rotate about the hallux", () => {
  const neck = humanHumanoid(path(["neck", "atlas", "head"]), "neck");
  assert.equal(neck.joints[1]!.carrier, "neck");
  assert.deepEqual(neck.joints[1]!.position, [2, 0, 0]);
  assert.equal(neck.skeleton.bones[1]!.parent, "neck");
  assert.equal(neck.skeleton.bones[1]!.rest.translation.x, 2);
  const foot = humanHumanoid(path(["leftFoot", "leftMidfoot", "leftHalluxProximal", "leftHalluxDistal"]), "foot");
  assert.deepEqual(foot.joints.map((joint) => joint.carrier), ["leftFoot", "leftFoot", "leftToes", "leftToes"]);
  assert.equal(foot.skeleton.bones[1]!.rest.translation.x, 2);
  assert.equal(foot.skeleton.bones.length, 2);
});

test("the bent elbow carries its distal mesh without changing the bind topology", () => {
  const body = humanHumanoid(path(["leftUpperArm", "leftLowerArm", "leftHand"]), "arm");
  const mesh: IAutoMovieModel = {
    id: "arm", name: "arm", origin: "generated", materials: [], asset: null, skeleton: null, body: null,
    parts: [{
      id: "leftHand", name: null, attachedBone: null, transform: null, material: null,
      geometry: { type: "mesh", mesh: {
        positions: [3, 0, 0, 4, 0, 0, 3, 1, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
      } },
    }],
  };
  const rest = humanPolygonModules(body, mesh);
  const bent = humanPolygonModules(body, mesh, {
    skeleton: "arm", root: null,
    joints: [{ bone: "leftLowerArm", flexion: 90, abduction: null, twist: null }],
  });
  assert.ok(rest.success && bent.success);
  assert.deepEqual(rest.value[0]!.indices, [0, 2, 1]);
  assert.deepEqual(bent.value[0]!.indices, rest.value[0]!.indices);
  assert.deepEqual(rest.value[0]!.positions, [0, 0, 3, 0, 0, 4, 0, 1, 3]);
  for (const [i, expected] of [1, 0, 2, 2, 0, 2, 1, 1, 2].entries())
    assert.ok(Math.abs(bent.value[0]!.positions[i]! - expected) < 1e-12);
  assert.equal(humanPolygonModules(body, mesh, { skeleton: "other", root: null, joints: [] }).success, false);
});

test("a bind reads observed radii in the joint frame without building a mesh", () => {
  const arm = path(["leftUpperArm", "leftLowerArm"]);
  const line = arm.centerlines[0]!;
  const rig = { ...arm, centerlines: [{ ...line, stations: [
    ...line.stations,
    { ...line.stations[1]!, id: "armEnd", joints: [], position: { x: 3, y: 0, z: 0 } },
  ] }] };
  const observed = arm.bones.map(({ bone }, i) => ({
    joint: bone, source: "test", posture: "T" as const, frame: "forward-up-left-mm" as const,
    center: { x: 0, y: 0, z: 1000 * (i + 1) }, radius: 30,
  }));
  assert.equal(humanPolygonBind(rig, observed.slice(0, 1)).success, false);
  const invalid = humanPolygonBind(rig, [
    { ...observed[0]!, section: { depth: 0, breadth: 1 } }, observed[1]!,
  ]);
  assert.ok(!invalid.success);
  const bind = humanPolygonBind(rig, observed);
  assert.ok(bind.success);
  assert.deepEqual(bind.value[1], {
    bone: "leftLowerArm", parent: "leftUpperArm", radius: 0.03, position: [0, 0, 2], tip: [0, 0, 3],
  });
});

test("polygon display follows the resolved slots in bind order without a second pose solve", () => {
  const neck = humanHumanoid(path(["neck", "atlas", "head"]), "neck");
  const display = AutoMovieHumanModel.prepareDisplay(neck, [
    { bone: "atlas", parent: "neck", position: [0, 0, 2], radius: 0.1, tip: null },
    { bone: "neck", parent: null, position: [0, 0, 1], radius: 0.1, tip: null },
  ]);
  const slots: IAutoMovieResolvedBone[] = [];
  assert.throws(() => display.posed(slots), /Missing resolved carrier/);
  slots[AutoMovieGeometryBoneIndex.neck] = {
    bone: "neck",
    worldPosition: { x: 4, y: 5, z: 6 },
    localRotation: { x: 0, y: 0, z: 1, w: 0 },
    worldRotation: { x: 0, y: 0, z: 1, w: 0 },
  };
  const swapped = slots.slice();
  swapped[AutoMovieGeometryBoneIndex.neck] = { ...slots[AutoMovieGeometryBoneIndex.neck]!, bone: "head" };
  assert.throws(() => display.posed(swapped), /Missing resolved carrier/);
  const shown = display.posed(slots);
  assert.deepEqual(shown.map(({ bone, position }) => [bone, position]), [
    ["atlas", { x: 6, y: 5, z: 3 }], ["neck", { x: 6, y: 5, z: 4 }],
  ]);
  assert.equal(shown[0]!.rotation.x, -1);
});

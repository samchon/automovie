import assert from "node:assert/strict";

import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import { test } from "vitest";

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

test("every joint of a figure states its range, and a finger the axes of its own bone", () => {
  const { bones } = humanHumanoid(path(["hips", "spine", "chest", "leftUpperArm", "leftLowerArm", "leftHand", "leftIndexProximal", "leftIndexIntermediate"]));
  assert.ok(bones.every(({ parent, constraint }) => (parent === null) === (constraint === null)));
  assert.deepEqual(bones.filter(({ axes }) => axes).map(({ bone }) => bone), ["leftIndexProximal"]);
});

test("unmapped centres retain offsets and the toes rotate about the hallux", () => {
  const neck = humanHumanoid(path(["neck", "atlas", "head"]));
  assert.equal(neck.joints[1]!.carrier, "neck");
  assert.deepEqual(neck.joints[1]!.position, [2, 0, 0]);
  assert.equal(neck.bones[1]!.parent, "neck");
  assert.equal(neck.bones[1]!.rest.translation.x, 2);
  const foot = humanHumanoid(path(["leftFoot", "leftMidfoot", "leftHalluxProximal", "leftHalluxDistal"]));
  assert.deepEqual(foot.joints.map((joint) => joint.carrier), ["leftFoot", "leftFoot", "leftToes", "leftToes"]);
  assert.equal(foot.bones[1]!.rest.translation.x, 2);
  assert.equal(foot.bones.length, 2);
});

test("each module of the polygon figure keeps its mesh and names the link that carries it", () => {
  const foot = humanHumanoid(path(["leftFoot", "leftMidfoot"]));
  const mesh: IAutoMovieModel = {
    id: "arm", name: "arm", origin: "generated", materials: [], asset: null, skeleton: null, body: null,
    parts: [{
      id: "leftMidfoot", name: null, attachedBone: null, transform: null, material: null,
      geometry: { type: "mesh", mesh: {
        positions: [3, 0, 0, 4, 0, 0, 3, 1, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
      } },
    }],
  };
  const modules = humanPolygonModules(foot, mesh);
  assert.ok(modules.success);
  assert.deepEqual(modules.value, [{
    bone: "leftMidfoot", carrier: "leftFoot", positions: [3, 0, 0, 4, 0, 0, 3, 1, 0], indices: [0, 1, 2],
  }]);
  const other = humanPolygonModules(humanHumanoid(path(["leftUpperArm"])), mesh);
  assert.ok(!other.success);
  assert.deepEqual(other.errors.map(({ value }) => value), ["leftMidfoot"]);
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

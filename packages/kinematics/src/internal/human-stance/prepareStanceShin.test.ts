import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { type IRig, rigSite } from "../performance/retainedRigs";
import { prepareStanceShin } from "./prepareStanceShin";

const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const shank: IAutoMoviePhysicalShape = {
  kind: "capsule", id: "tibia", material: "skin", halfLength: 0.125, radius: 0.125,
  transform: { position: { x: 0, y: -0.125, z: 0 }, rotation: Q.identity() },
};
const skeleton: IAutoMovieSkeleton = { id: "seat", bones: [
  { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
  { bone: "rightUpperLeg", parent: "hips", constraint: null, rest: Transform.identity() },
  { bone: "rightLowerLeg", parent: "rightUpperLeg", rest: { ...Transform.identity(), translation: { x: -0.125, y: 0.125, z: 0.5 } },
    constraint: { flexion: { min: 0, max: 135 }, abduction: null, twist: null } },
] };

function pose(source: IAutoMovieSkeleton): NonNullable<IRig["resolve"]> {
  const resolve = K.prepareResolvePose(source, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return (posed) => K.indexResolvedBones(resolve(posed));
}
const rig: IRig = {
  skeleton, parents: new Map(skeleton.bones.map((item) => [item.bone, item.parent])), resolve: pose(skeleton),
  sites: new Map([
    ["seat", { bone: "hips", frame: root }],
    ["kneeRight", { bone: "rightLowerLeg", frame: { position: { x: 0, y: 0, z: 0.125 },
      rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) } }],
  ]),
};

test("a floor knee selects the measured shank envelope and reads its new lowest solid after a turn", () => {
  assert.equal(prepareStanceShin(rig, "kneeRight"), undefined);
  const distal: IAutoMoviePhysicalShape = { kind: "sphere", id: "distal", material: "skin", radius: 0.0625,
    transform: { ...root, position: { x: 0, y: -0.5, z: 0 } } };
  const body: IRig = { ...rig, geometry: { joints: [], segments: [{ bone: "rightLowerLeg", shapes: [distal, shank] }] } };
  assert.equal(prepareStanceShin(body, "kneeLeft"), undefined);
  assert.equal(prepareStanceShin(body, "seat"), undefined);
  const swapped = new Map(body.sites).set("kneeLeft", body.sites.get("kneeRight")!);
  assert.equal(prepareStanceShin({ ...body, sites: swapped }, "kneeLeft"), undefined);
  const read = prepareStanceShin(body, "kneeRight")!;
  const placed = read.read(rig.resolve!({ skeleton: "seat", root: null, joints: [] }));
  assert.equal(read.patch.length, 1);
  assert.ok(nclose(placed.position.z, 0.625, Film.FILM_REFINEMENT));
  // The distal sphere extends below the upright capsule. After folding,
  // only the capsule's two ends supply the supporting segment.
  assert.ok(nclose(read.lowest(placed), -0.4375, Film.FILM_REFINEMENT));
  const folded = rig.resolve!({ skeleton: "seat", root: null,
    joints: [{ bone: "rightLowerLeg", flexion: 90, abduction: 0, twist: 0 }] });
  const facing = read.read(folded);
  const carrier = rigSite(rig, folded, "rightLowerLeg")!;
  const bottom = Geometry.preparePhysicalShapeSupport(shank)(carrier, { x: 0, y: -1, z: 0 });
  assert.ok(nclose(read.lowest(facing), bottom.y, Film.FILM_REFINEMENT));
  assert.ok(nclose(bottom.y, 0, Film.FILM_REFINEMENT));
});

test("a tucked forefoot lifts the ankle and selects the proximal shank feature against the same floor", () => {
  const tucked: IAutoMovieSkeleton = { id: "tucked", bones: [...skeleton.bones,
    { bone: "rightFoot", parent: "rightLowerLeg", constraint: null,
      rest: { ...Transform.identity(), translation: { x: 0, y: -0.5, z: 0 } } },
    { bone: "rightToes", parent: "rightFoot", constraint: null,
      rest: { ...Transform.identity(), translation: { x: 0, y: 0, z: 0.25 } } },
  ] };
  const sites = new Map(rig.sites);
  sites.set("toeRight", { bone: "rightToes", frame: { ...root, position: { x: 0, y: -0.015, z: 0.05 } } });
  const body: IRig = { ...rig, skeleton: tucked, sites, geometry: { joints: [], segments: [
    { bone: "rightLowerLeg", shapes: [shank] },
  ] } };
  const shin = prepareStanceShin(body, "kneeRight", true)!;
  assert.ok(shin.flexion && shin.flexion.knee > 90);
  const { knee, ankle, toe } = shin.flexion;
  const bones = pose(tucked)({ skeleton: tucked.id, root: null, joints: [
    { bone: "rightLowerLeg", flexion: knee, abduction: 0, twist: 0 },
    { bone: "rightFoot", flexion: ankle, abduction: 0, twist: 0 },
    { bone: "rightToes", flexion: toe, abduction: 0, twist: 0 },
  ] });
  const surface = shin.read(bones);
  const tip = rigSite(body, bones, "toeRight")!;
  assert.ok(nclose(surface.position.y, tip.position.y, Film.FILM_REFINEMENT));
  assert.ok(nclose(shin.lowest(surface), tip.position.y, Film.FILM_REFINEMENT));
  assert.equal(shin.patch.length, 0);
});

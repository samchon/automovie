import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieMotionHumanSupport as Support,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { ISupportInput } from "../human-support/ISupportInput";
import { lyingPatch } from "../human-support/lyingPatch";
import { supportWindows } from "../human-support/supportWindows";
import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IStanceTask } from "./IStanceTask";
import { prepareCrossingClearance } from "./prepareCrossingClearance";
import { prepareCrossingSwing } from "./prepareCrossingSwing";
import { prepareRimPlane } from "./prepareRimPlane";
import { prepareStanceClock } from "./prepareStanceClock";
import { prepareStanceFit } from "./prepareStanceFit";
import { prepareStanceJoints } from "./prepareStanceJoints";
import { prepareStanceShin } from "./prepareStanceShin";
import { prepareStanceSpan } from "./prepareStanceSpan";
import { prepareStanceTrack } from "./prepareStanceTrack";

function hinge(observe: () => void) {
  const root: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
  const seat: Frame = { rotation: { x: 0, y: 0, z: 1, w: 0 }, position: root.position };
  const skeleton: IAutoMovieSkeleton = { id: "seat", bones: [
    { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
    { bone: "rightUpperLeg", parent: "hips", constraint: null, rest: Transform.identity() },
    { bone: "rightLowerLeg", parent: "rightUpperLeg", rest: { ...Transform.identity(),
      translation: { x: -0.125, y: 0.125, z: 0.5 } },
      constraint: { flexion: { min: 0, max: 135 }, abduction: null, twist: null } },
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const rig: IRig = {
    skeleton, parents: new Map(skeleton.bones.map((item) => [item.bone, item.parent])),
    sites: new Map([
      ["seat", { bone: "hips", frame: seat }],
      ["kneeRight", { bone: "rightLowerLeg", frame: { position: { x: 0, y: 0, z: 0.125 },
        rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90) } }],
    ]),
    segments: { id: "load", mass: 1, centerOfMass: root.position, provenance: "Point load at the seat",
      segments: [{ bone: "hips", mass: 1, neutral: root, centerOfMass: root.position,
        shapes: [], inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: root.rotation }], joints: [] },
    resolve(pose) {
      observe();
      return K.indexResolvedBones(resolve(pose));
    },
  };
  const input: ISupportInput = {
    root, rig, bones: K.indexResolvedBones(resolve({ skeleton: skeleton.id, joints: [], root: null })),
    joints: [], times: new Map(), entry: [], end: 1, station: () => undefined,
    row: { action: "fold", performer: "a", program: "transfer", occurrence: { root: "fold", path: ["fold"], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, entryBase: "seated", exitBase: "kneeling",
      defaults: [], variations: [], requested: undefined, events: [], decisive: null, instants: [] },
  };
  const model = prepareStanceJoints(input, new Set(["rightLowerLeg"]));
  const fit = prepareStanceFit(input, model, 0);
  const knee: Frame = { ...root, position: { x: -0.125, y: 0, z: 0.5 } };
  const seated: IStanceTask = { bearing: { part: "seat", site: "seat", start: 0, end: 1 }, target: root };
  const bearing: IStanceTask = { bearing: { part: "rightLowerLeg", site: "kneeRight", start: 0, end: 1 }, target: knee };
  const folded = model.angles(0, 0, { rightLowerLeg: [90, 0, 0] }, false);
  return { input, root, rig, model, fit, knee, seated, bearing, folded };
}

test("the lying footprint excludes elevated points and a moving leg's descendants", () => {
  const { input, root } = hinge(() => assert.fail("the entered bones are already resolved"));
  const sphere = (x: number, y: number, z: number): IAutoMoviePhysicalShape => ({
    kind: "sphere", material: "test", id: String(x), radius: 0.125, transform: { ...root, position: { x, y, z } },
  });
  const rig: IRig = { ...input.rig, geometry: { joints: [], segments: [
    { bone: "hips", shapes: [sphere(-1, 0.125, 0), sphere(1, 0.125, 0), sphere(0, 0.125, 1), sphere(2, 1, 0)] },
    { bone: "rightLowerLeg", get shapes(): never { return assert.fail("moving surface read"); } },
  ] } };
  const patch = lyingPatch({ ...input, rig }, new Set(["rightUpperLeg"]), 0);
  assert.equal(patch?.patch?.length, 3);
  assert.equal(patch?.clearance, 0);
  assert.equal(lyingPatch({ ...input, rig }, new Set(["hips"]), 0), undefined);
});

test("a seat schedules only its declared linked stations and rejects missing targets", () => {
  const { input, rig, root } = hinge(() => assert.fail("window validation does not solve bones"));
  const sites = new Map(rig.sites);
  sites.set("ballRight", { bone: "rightFoot", frame: root });
  const windows = (present: boolean) => supportWindows({ ...input, rig: { ...rig, sites },
    times: new Map([["load", 0.5]]), station(target) {
      if (!("type" in target)) return undefined;
      if (target.type === "seat") return { frame: root, support: { kind: "prop", subject: "body", point: "seat" },
        seat: { kind: "seat", id: "seat", extent: null, frame: Transform.identity(), footrests: { right: "rest" } } };
      if (target.type === "site" && target.site === "rest" && present)
        return { frame: root, support: { kind: "prop", subject: "body", point: target.site } };
      return undefined;
    } }, { contacts: [{ effector: { type: "pelvis" }, target: {
      type: "seat", seat: { carrier: "body", point: "seat" }, contacts: [
        { type: "footrest", side: "right", start: "load" },
        { type: "handhold", side: "left", start: "load" },
      ],
    } }] }, true);
  const placed = windows(true);
  assert.ok(placed.success);
  assert.deepEqual(placed.value.bearings.map((b) => [b.site, b.start]), [["seat", 0], ["ballRight", 0.5]]);
  assert.equal(windows(false).success, false);
});

test("a heel and ball can share an instant but cannot overlap during a pivot", () => {
  const { input, rig, root } = hinge(() => assert.fail("window validation does not solve bones"));
  const sites = new Map(rig.sites);
  for (const name of ["heelRight", "ballRight"]) sites.set(name, { bone: "rightFoot", frame: root });
  const windows = (start: number) => supportWindows({ ...input, rig: { ...rig, sites },
    times: new Map([["release", 0.5], ["land", start]]) }, { contacts: [
      { effector: { type: "foot", side: "right", point: "heel" }, kind: "pivot", end: "release" },
      { effector: { type: "foot", side: "right", point: "ball" }, kind: "pivot", start: "land" },
    ] }, true);
  const joined = windows(0.5);
  assert.ok(joined.success);
  assert.deepEqual(joined.value.bearings.map((b) => b.site), ["heelRight", "ballRight"]);
  assert.equal(windows(0.25).success, false);
  assert.equal(windows(0.75).success, false);
});

test("an included angle uses the mean landmark and cannot move a pinned entry", () => {
  const { fit, seated, folded } = hinge(() => assert.fail("a fixed entry must use the supplied bones"));
  const points = [
    [{ bone: "hips", point: { x: 1, y: 1, z: 0 } }, { bone: "hips", point: { x: 1, y: -1, z: 0 } }],
    [{ bone: "hips" }],
    [{ bone: "hips", point: { x: 0, y: 1, z: 0 } }],
  ] as const;
  const exact = (value: number) => fit([seated], 0, folded, folded, true, false, undefined, false,
    [{ points, degrees: { type: "exact", value } }]);
  assert.equal(exact(90).accepted, true);
  assert.equal(exact(45).accepted, false);
  assert.equal(fit([seated], 0, folded, folded, true, false, undefined, false,
    [{ points, degrees: { type: "range", minimum: 80, maximum: 90 } }]).accepted, true);
  assert.equal(fit([seated], 0, folded, folded, true, false, undefined, false,
    [{ points: [points[0], points[1], points[0]], degrees: { type: "exact", value: 90 } }]).accepted, false);
});

test("the inclined shin escapes across a turned rim even when its axis extents still overlap", () => {
  const { root } = hinge(() => {});
  const slab = { kind: "box" as const, id: "top", material: "wood", transform: root,
    halfExtents: { x: 1, y: 0.125, z: 0.5 } };
  const shin: IAutoMoviePhysicalShape = { kind: "hull", id: "shin", material: "skin", transform: root,
    points: [-0.125, 0.125].flatMap((x) => [{ x, y: 0.25, z: 0.25 }, { x, y: 0, z: 0.5 }, { x, y: 0.25, z: 0.5 }]) };
  const placed = { position: { x: 1, y: 0.25, z: 2 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90) };
  const gap = prepareRimPlane(shin, slab, placed);
  const project = vi.spyOn(Rigid, "preparePoint");
  try {
    const pose = { ...placed, position: { ...placed.position } };
    for (let i = 0; i < 128; ++i)
      assert.ok(nclose(gap(pose), 0.125 * Math.SQRT1_2, Number.EPSILON * 8));
    assert.equal(project.mock.calls.length, 1);
    pose.position.x = 1.125;
    assert.ok(gap(pose) <= Number.EPSILON * 8);
    const raised = Rigid.prepareCompose(placed)({ position: { x: 0, y: 0.25, z: -0.5 }, rotation: Q.identity() });
    assert.equal(gap(raised), 0);
    assert.ok(nclose(gap(placed), 0.125 * Math.SQRT1_2, Number.EPSILON * 8));
  } finally {
    project.mockRestore();
  }
});

test("a fixed crossing rejects an embedded entry without moving it or resolving another pose", () => {
  let calls = 0;
  const { input, root, model, seated, folded } = hinge(() => ++calls);
  const sphere: IAutoMoviePhysicalShape = { kind: "sphere", material: "test", id: "ball", transform: root, radius: 0.125 };
  const crossing = { subject: "obstacle", frame: root, points: {}, shapes: [sphere] };
  const rig = { ...input.rig, geometry: { joints: [], segments: [{ bone: "hips", shapes: [sphere] }] } };
  const fit = prepareStanceFit({ ...input, rig, crossing }, model, 0);
  const result = fit([seated], 0, folded, folded, true);
  assert.equal(result.accepted, false);
  assert.equal(result.miss, 0.25);
  assert.equal(calls, 0);
});

test("only a free crossing can pivot about a loaded normal to clear an off-centre obstacle", () => {
  const { input, root, model, seated, folded } = hinge(() => {});
  const sphere: IAutoMoviePhysicalShape = { kind: "sphere", material: "test", id: "ball",
    transform: { ...root, position: { x: 0.5, y: 0, z: 0 } }, radius: 0.0625 };
  const crossing = { subject: "obstacle", frame: { ...root, position: { x: 0, y: 0, z: 0.1 } },
    points: {}, shapes: [sphere] };
  const rig = { ...input.rig, geometry: { joints: [], segments: [{ bone: "hips", shapes: [sphere] }] } };
  const fit = prepareStanceFit({ ...input, rig, crossing }, model, 0);
  assert.equal(fit([seated], 0, folded, folded, false, false).accepted, false);
  const clear = fit([seated], 0, folded, folded, false, false, undefined, true);
  assert.ok(clear.accepted);
  assert.ok(clear.heading > 0);
  assert.equal(clear.x.length, folded.length);
  assert.ok(vclose(clear.root.position, root.position, Film.FILM_REFINEMENT));
  assert.ok(Geometry.preparePhysicalShapePairDistance(sphere, sphere)(clear.root, crossing.frame) >= -Film.FILM_RIGID);
});

test("a foot crosses above the slab and reuses its measured sole and obstacle readers", () => {
  const { input, root, rig } = hinge(() => assert.fail("swing must use the entered pose"));
  const skeleton: IAutoMovieSkeleton = { id: "cross", bones: [...rig.skeleton!.bones,
    { bone: "rightFoot", parent: "rightLowerLeg", constraint: null, rest: Transform.identity() },
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const bones = K.indexResolvedBones(resolve({ skeleton: skeleton.id, joints: [], root: null }));
  const sites = new Map(rig.sites);
  sites.set("soleRight", { bone: "rightFoot", frame: { ...root, position: { x: 0, y: -0.125, z: 0 } } });
  const sphere: IAutoMoviePhysicalShape = { kind: "sphere", material: "skin", id: "foot", transform: root, radius: 0.125 };
  const body = { ...rig, skeleton, sites, geometry: { joints: [], segments: [{ bone: "rightFoot", shapes: [sphere] }] } };
  const frame = { ...root, position: { x: -0.125, y: 0.125, z: 0.5 } };
  const crossing = { subject: "top", frame, points: {}, shapes: [sphere] };
  const source = { ...input, rig: body, bones, crossing };
  const inspect = prepareCrossingClearance(source)!();
  assert.equal(inspect.inspect(root, bones), true);
  assert.equal(inspect.inspect(root, bones), false);
  assert.equal(inspect.active.size, 1);
  const gap = inspect.active.get("rightFoot")!;
  assert.equal(gap(root, bones), 0.25);
  const from = { part: "rightFoot" as const, site: "soleRight", start: 0, end: 1, frame: root };
  const to = { ...from, frame: { ...root, position: { x: 0, y: 0, z: 1 } }, start: 2, end: 3 };
  const swing = prepareCrossingSwing(source, from, to, 0.25, Sampling.prepareMinimumJerk())!;
  for (let i = 128; i >= 0; --i) {
    const p = swing(i / 128).target!.position;
    if (p.z > 0 && p.z < 1) {
      assert.equal(p.y, 0.375);
      assert.equal(gap({ ...root, position: { ...root.position, y: p.y } }, bones), 0);
    }
  }
  assert.equal(prepareCrossingSwing(source, from, from, 0.25, Sampling.prepareMinimumJerk()), undefined);
  const pass = prepareCrossingSwing(source, from, to, 0.25, Sampling.prepareMinimumJerk(), [
    { part: "rightHand", site: "palmBearingRight", start: 1, end: 3,
      frame: { ...root, position: { x: -0.125, y: 0.25, z: 0.5 } } },
    { part: "leftFoot", site: "soleLeft", start: 1, end: 2,
      frame: { ...root, position: { x: 0.375, y: 0.25, z: 0.5 } } },
  ])!;
  assert.deepEqual(pass(0).target!.position, from.frame.position);
  assert.deepEqual(pass(1).target!.position, to.frame.position);
  assert.equal(pass(0.5).target!.position.x, 0.125);
});

test("a measured hinge skips descent at the preferred pose and fits a displaced knee without moving the seat", () => {
  let calls = 0;
  const { root, rig, model, fit, knee, seated, bearing, folded } = hinge(() => ++calls);
  const extended = model.angles(0, 0, { rightLowerLeg: [60, 0, 0] }, false);
  assert.ok(fit([seated, bearing], 0, folded, extended, false).accepted);
  assert.equal(calls, 1);
  const solved = fit([seated, bearing], 0, extended, extended, false);
  assert.ok(solved.accepted);
  assert.ok(calls > 2);
  const world = Rigid.prepareCompose(solved.root);
  assert.ok(vclose(world(rigSite(rig, solved.bones, "kneeRight")!).position, knee.position, Film.FILM_REFINEMENT));
  assert.ok(vclose(world(rigSite(rig, solved.bones, "seat")!).position, root.position, Film.FILM_REFINEMENT));
  const remote = { ...bearing, target: { ...knee, position: { ...knee.position, z: 2 } } };
  const refused = fit([seated, remote], 0, folded, folded, false);
  assert.ok(!refused.accepted && refused.miss > 1);
  const previous = calls;
  assert.ok(fit([seated, bearing], 0, folded, extended, false).accepted);
  assert.equal(calls, previous + 1);
});

test("the knee stays planted through a moving pelvis arc with all refinement confined to preparation", () => {
  let calls = 0;
  const { root, rig, model, fit, knee, bearing, folded } = hinge(() => ++calls);
  const leaning = model.angles(60, 0, { rightLowerLeg: [30, 0, 0] }, false);
  const held = [bearing];
  function key(second: number, x: number[]) {
    const result = fit(held, 0, x, x, false, false);
    assert.ok(result.accepted);
    return { second, x: result.x, position: result.root.position, yaw: 0 };
  }
  const a = key(0, folded), b = key(1, leaning);
  const span = prepareStanceSpan(rig, root, model, fit, Sampling.prepareMinimumJerk());
  const before = calls;
  const at = span(a, b, held);
  assert.ok(at);
  assert.ok(calls > before);
  const prepared = calls;
  const samples = [1, 0.5, 0.25, 0.75, 0, 0.25].map(at);
  assert.equal(calls, prepared);
  assert.deepEqual(samples[2], samples[5]);
  for (const pose of samples) {
    const bones = model.resolve(pose.joints);
    const skin = Rigid.prepareCompose(pose.root)(rigSite(rig, bones, "kneeRight")!);
    assert.ok(vclose(skin.position, knee.position, Film.FILM_SLIP / 2));
  }
});

const shank: IAutoMoviePhysicalShape = {
  kind: "capsule", id: "tibia", material: "skin", halfLength: 0.125, radius: 0.125,
  transform: { position: { x: 0, y: -0.125, z: 0 }, rotation: Q.identity() },
};

test("a floor knee selects the measured shank envelope and reads its new lowest solid after a turn", () => {
  const { rig, input, root } = hinge(() => {});
  assert.equal(prepareStanceShin(rig, "kneeRight"), undefined);
  const distal: IAutoMoviePhysicalShape = { kind: "sphere", id: "distal", material: "skin", radius: 0.0625,
    transform: { ...root, position: { x: 0, y: -0.5, z: 0 } } };
  const body = { ...rig, geometry: { joints: [], segments: [{ bone: "rightLowerLeg", shapes: [distal, shank] }] } };
  assert.equal(prepareStanceShin(body, "kneeLeft"), undefined);
  assert.equal(prepareStanceShin(body, "seat"), undefined);
  const swapped = new Map(body.sites).set("kneeLeft", body.sites.get("kneeRight")!);
  assert.equal(prepareStanceShin({ ...body, sites: swapped }, "kneeLeft"), undefined);
  const read = prepareStanceShin(body, "kneeRight")!;
  const placed = read.read(input.bones);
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
  const { rig, root } = hinge(() => {});
  const skeleton: IAutoMovieSkeleton = { id: "tucked", bones: [...rig.skeleton!.bones,
    { bone: "rightFoot", parent: "rightLowerLeg", constraint: null,
      rest: { ...Transform.identity(), translation: { x: 0, y: -0.5, z: 0 } } },
    { bone: "rightToes", parent: "rightFoot", constraint: null,
      rest: { ...Transform.identity(), translation: { x: 0, y: 0, z: 0.25 } } },
  ] };
  const sites = new Map(rig.sites);
  sites.set("toeRight", { bone: "rightToes", frame: { ...root, position: { x: 0, y: -0.015, z: 0.05 } } });
  const body = { ...rig, skeleton, sites, geometry: { joints: [], segments: [
    { bone: "rightLowerLeg", shapes: [shank] },
  ] } };
  const shin = prepareStanceShin(body, "kneeRight", true)!;
  assert.ok(shin.flexion && shin.flexion.knee > 90);
  const { knee, ankle, toe } = shin.flexion;
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const bones = K.indexResolvedBones(resolve({ skeleton: skeleton.id, root: null, joints: [
    { bone: "rightLowerLeg", flexion: knee, abduction: 0, twist: 0 },
    { bone: "rightFoot", flexion: ankle, abduction: 0, twist: 0 },
    { bone: "rightToes", flexion: toe, abduction: 0, twist: 0 },
  ] }));
  const surface = shin.read(bones);
  const tip = rigSite(body, bones, "toeRight")!;
  assert.ok(nclose(surface.position.y, tip.position.y, Film.FILM_REFINEMENT));
  assert.ok(nclose(shin.lowest(surface), tip.position.y, Film.FILM_REFINEMENT));
  assert.equal(shin.patch.length, 0);
});

test("a repeated floor knee binds the measured shank once and retains its supporting edge through seeks", () => {
  let calls = 0, reads = 0;
  const { input, rig } = hinge(() => ++calls);
  const sites = new Map(rig.sites);
  const skin = sites.get("kneeRight")!;
  sites.set("kneeRight", { ...skin, frame: { ...skin.frame, position: { x: 0, y: 0, z: 0.0625 } } });
  const seat = { part: "seat", kind: "bear" } as const;
  const knee: Support.IStance = { duration: 1, contacts: [seat, { part: "rightKnee", kind: "bear" }],
    prefer: { joints: { rightLowerLeg: { flexion: 90 } } } };
  const clock = prepareStanceClock({ type: "stanceSupport", props: {
    stances: [knee, knee, { duration: 1, contacts: [seat], free: ["rightKnee"] }, knee, knee],
  } }, new Map([["seat", { effector: { type: "pelvis", point: "seat" } }]] as const), 0,
  { digest: (value) => JSON.stringify(value) });
  assert.ok(clock.success);
  const { seconds: end, anchors, support } = clock.value;
  const row = { ...input.row, interval: { start: 0, end } };
  const prepare = (body: IRig) => prepareStanceTrack({
    ...input, rig: body, row, end, times: new Map(Object.entries(anchors)),
  }, support.props, []);
  const absent = prepare(rig);
  assert.ok(!absent.success && absent.errors[0]!.kind === "reference");
  const body: IRig = { ...rig, sites, geometry: { joints: [], segments: [
    { bone: "leftLowerLeg", get shapes(): never { return assert.fail("unrelated leg read"); } },
    { bone: "rightLowerLeg", get shapes() { ++reads; return [shank]; } },
  ] } };
  const result = prepare(body);
  assert.ok(result.success);
  assert.equal(reads, 1);
  const knees = result.value.contacts.filter((c) => c.region === "kneeRight");
  assert.deepEqual(knees.map((c) => [c.start, c.end]), [[1, 2], [4, 5]]);
  for (const contact of knees) {
    assert.equal(contact.part, "rightLowerLeg");
    assert.ok(contact.support.kind === "ground" && contact.support.frame);
    const material = contact.material!;
    assert.equal(material.bone, contact.part);
    assert.deepEqual(material.normal, { x: 0, y: 1, z: 0 });
    assert.ok(nclose(material.clearance, 0, Film.FILM_REFINEMENT));
    const patch = material.patch!.map(Rigid.preparePoint(contact.support.frame));
    assert.equal(patch.length, 2);
    patch.sort((a, b) => a.z - b.z);
    assert.ok(vclose(patch[0]!, { x: -0.125, y: 0, z: 0.25 }, Film.FILM_REFINEMENT));
    assert.ok(vclose(patch[1]!, { x: -0.125, y: 0, z: 0.5 }, Film.FILM_REFINEMENT));
  }
  const prepared = calls;
  const poses = [5, 1.5, 4.25, 2, 1.5].map((time) => result.value.at(time, true));
  assert.equal(calls, prepared);
  assert.equal(reads, 1);
  const lowest = Geometry.preparePhysicalShapeBoundsLowest(shank);
  for (const pose of poses) {
    const bones = body.resolve!({ skeleton: "seat", root: null, joints: [...pose.joints] });
    const world = Rigid.prepareCompose(pose.root);
    assert.ok(nclose(lowest(world(rigSite(body, bones, "rightLowerLeg")!)), 0, Film.FILM_REFINEMENT));
    assert.ok(nclose(world(rigSite(body, bones, "kneeRight")!).position.y, 0.0625, Film.FILM_REFINEMENT));
  }
});

test("a relative thigh brace on two knees does not pull the mass centre onto the rear toes", () => {
  const { input, root, rig } = hinge(() => {});
  const down = { x: 0, y: 0, z: 1, w: 0 };
  const skeleton: IAutoMovieSkeleton = { id: "both-knees", bones: [
    { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
    { bone: "leftFoot", parent: "hips", constraint: null, rest: Transform.identity() },
    { bone: "rightFoot", parent: "hips", constraint: null, rest: Transform.identity() },
    { bone: "leftLowerLeg", parent: "hips", constraint: null, rest: Transform.identity() },
    { bone: "rightLowerLeg", parent: "hips", constraint: null, rest: Transform.identity() },
    { bone: "rightHand", parent: "hips", constraint: {
      flexion: { min: -45, max: 45 }, abduction: null, twist: null,
    }, rest: { ...Transform.identity(), translation: { x: -0.125, y: 0.25, z: 0 } } },
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const sites = new Map([
    ["toeLeft", { bone: "leftFoot" as const, frame: { position: { x: 0.125, y: 0, z: -0.5 }, rotation: down } }],
    ["toeRight", { bone: "rightFoot" as const, frame: { position: { x: -0.125, y: 0, z: -0.5 }, rotation: down } }],
    ["kneeLeft", { bone: "leftLowerLeg" as const, frame: { position: { x: 0.125, y: 0, z: 0 }, rotation: down } }],
    ["kneeRight", { bone: "rightLowerLeg" as const, frame: { position: { x: -0.125, y: 0, z: 0 }, rotation: down } }],
    ["palmRight", { bone: "rightHand" as const, frame: { position: { x: 0, y: 0, z: 0.125 }, rotation: Q.identity() } }],
  ]);
  const body: IRig = {
    ...rig, skeleton, sites,
    parents: new Map(skeleton.bones.map((item) => [item.bone, item.parent])),
    segments: { id: "load", mass: 1, centerOfMass: { x: 0, y: 0.5, z: -0.1 }, provenance: "Two-knee balance",
      segments: [{ bone: "hips", mass: 1, neutral: root, centerOfMass: { x: 0, y: 0.5, z: -0.1 },
        shapes: [], inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: root.rotation }], joints: [] },
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  };
  const bones = body.resolve!({ skeleton: skeleton.id, root: null, joints: [] });
  const model = prepareStanceJoints({ rig: body, joints: [] }, new Set(["rightHand"]));
  const fit = prepareStanceFit({ ...input, rig: body, bones }, model, 0);
  const tasks: IStanceTask[] = [
    { bearing: { part: "leftFoot", site: "toeLeft", start: 0, end: 1 },
      target: { position: { x: 0.125, y: 0, z: -0.5 }, rotation: Q.identity() } },
    { bearing: { part: "rightFoot", site: "toeRight", start: 0, end: 1 },
      target: { position: { x: -0.125, y: 0, z: -0.5 }, rotation: Q.identity() } },
    { bearing: { part: "leftLowerLeg", site: "kneeLeft", start: 0, end: 1 },
      target: { position: { x: 0.125, y: 0, z: 0 }, rotation: Q.identity() } },
    { bearing: { part: "rightLowerLeg", site: "kneeRight", start: 0, end: 1 },
      target: { position: { x: -0.125, y: 0, z: 0 }, rotation: Q.identity() } },
    { bearing: { part: "rightHand", site: "palmRight", start: 0, end: 1 },
      relative: { bone: "hips", frame: { position: { x: -0.125, y: 0.25, z: 0.125 }, rotation: down } },
      tangent: "relative" },
  ];
  const preferred = model.angles(0, 0, { rightHand: [15, 0, 0] }, false);
  const solved = fit(tasks, 0, preferred, preferred, false, true);
  assert.ok(solved.accepted, `expected accepted fit, got miss=${solved.miss} outside=${solved.outside} at ${solved.where}`);
  assert.equal(solved.outside, 0);
  assert.ok(vclose(solved.root.position, root.position, Film.FILM_REFINEMENT));
});

test("stance fit resolves an out-of-hull balance violation via analytic CoM Jacobian and active-set inequality", () => {
  const { input, root, rig } = hinge(() => {});
  const skeleton: IAutoMovieSkeleton = { id: "balance-ineq", bones: [
    { bone: "hips", parent: null, constraint: null, rest: Transform.identity() },
    { bone: "spine", parent: "hips", rest: { ...Transform.identity(), translation: { x: 0, y: 0.5, z: 0 } },
      constraint: { flexion: { min: -45, max: 45 }, abduction: null, twist: null } },
  ] };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const sites = new Map([
    ["seat", { bone: "hips" as const, frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } }],
  ]);
  // Mass sits on spine at y=+0.5, z=+0.5; tilting hips pitch or flexing spine pulls CoM back over z=0.
  const body: IRig = {
    ...rig, skeleton, sites,
    parents: new Map(skeleton.bones.map((item) => [item.bone, item.parent])),
    segments: { id: "load", mass: 1, centerOfMass: { x: 0, y: 1, z: 0.25 }, provenance: "Balance inequality test",
      segments: [{ bone: "spine", mass: 1, neutral: root, centerOfMass: { x: 0, y: 0.5, z: 0.25 },
        shapes: [], inertia: { x: 1, y: 1, z: 1 }, inertiaRotation: root.rotation }], joints: [] },
    resolve: (pose) => K.indexResolvedBones(resolve(pose)),
  };
  const bones = body.resolve!({ skeleton: skeleton.id, root: null, joints: [] });
  const model = prepareStanceJoints({ rig: body, joints: [] }, new Set(["spine"]));
  const fit = prepareStanceFit({ ...input, rig: body, bones }, model, 0);
  const seatTask: IStanceTask = {
    bearing: { part: "seat", site: "seat", start: 0, end: 1 },
    target: { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() },
  };
  const preferred = model.angles(0, 0, { spine: [0, 0, 0] }, false);
  const solved = fit([seatTask], 0, preferred, preferred, false, true);
  assert.ok(solved.accepted, `expected balanced solution, got outside=${solved.outside} status=${solved.balanceStatus} miss=${solved.miss}`);
  assert.equal(solved.balanceStatus, "supported");
  assert.ok(solved.outside <= Film.FILM_REFINEMENT);
});

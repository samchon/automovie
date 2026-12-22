import { vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { MotionEnvelope } from "./MotionEnvelope";
import { bindKinematicReader } from "./bindKinematicReader";
import { cloneSubjectSample } from "./cloneSubjectSample";
import { prepareRootTracks } from "./prepareRootTracks";
import type { IRig } from "./retainedRigs";
import { selectWindow } from "./selectWindow";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const identity = { position: { x: 0, y: 0, z: 0 }, rotation };

test("the displayed terminal material follows the fitted digit, including rotated seeks", () => {
  const sites: IRig["sites"] = new Map([["indexTipRight", { bone: "rightIndexDistal",
    frame: { position: { x: 0.02, y: 0, z: 0 }, rotation } }]]);
  const actor: Reader.ISubject = {
    id: "a", root: identity, motion: null, placement: null, bones: null, clinical: null,
    frames: [{ type: "display-site", path: ["indexTipRight"], performer: "a",
      world: { translation: identity.position, rotation, scale: { x: 1, y: 1, z: 1 } } }],
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [],
    coverage: null, surfaces: [], bindings: [],
  };
  const plan = prepareRootTracks(actor, [], [], { start: 0, end: 2 }, [], { sites, human: true, parents: new Map() });
  for (const filmSecond of [2, 0, 1, 2]) {
    const sample = plan.sample({ filmSecond }, undefined, (_, owner) => ({
      success: true, value: { ...owner, bones: K.indexResolvedBones([{
        bone: "rightIndexDistal", localRotation: rotation, worldRotation: { x: 0, y: 1, z: 0, w: 0 },
        worldPosition: { x: filmSecond, y: 0, z: 0 },
      }]) },
    }));
    assert.equal(sample.subject.frames[0]!.world.translation.x, filmSecond - 0.02);
  }
});

test("bounds-only seeks leave hull points unread and each narrow-phase reader owns its points", () => {
  let reads = 0;
  const actor: Reader.ISubject = {
    id: "a", root: identity, motion: null, placement: null, bones: null, frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [],
    coverage: null, surfaces: [], bindings: [],
  };
  const interval = { start: 0, end: 3 };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "solid" }, environment: undefined,
    performers: [], simulations: [], groupContacts: [], forces: [], props: [],
    timing: { interval, actions: [], performers: ["a"], calls: [], events: [], cues: [], interactions: [], tracks: [] },
  };
  const points = [{ x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
  const plan = prepareRootTracks(actor, [{
    entryId: "a", id: "h", frame: identity, partId: "tip", material: null, anchored: false,
    bounds: { min: identity.position, max: { x: 1, y: 1, z: 1 } },
    geometry: { kind: "hull", get points() { ++reads; return points; } },
  }], [], interval);
  const result = bindKinematicReader(snapshot, { shapes: ["a"] }, {
    performers: [actor], plans: [plan], rigs: new Map(), pending: new Set(), simulations: [],
    recording: false, domains: false, props: { declarations: [], sites: new Map() },
  });
  assert.ok(result.success);
  const reader = result.value;
  function read(filmSecond: number) {
    const sample = reader.read({ filmSecond });
    assert.ok(sample.success);
    return sample.value.shapes[0]!;
  }
  reads = 0;
  const first = read(2);
  for (const t of [0, 1, 2, 0]) assert.equal(read(t).bounds.max.x, 1);
  assert.equal(reads, 0);
  const solid = first.geometry;
  assert.ok(solid.kind === "hull");
  solid.points[0]!.x = 99;
  assert.equal(first.geometry, solid);
  assert.equal(reads, 1);
  const other = read(2).geometry;
  assert.ok(other.kind === "hull");
  assert.equal(other.points[0]!.x, 0);
  assert.equal(reads, 2);
});

test("a retained release has exactly one rigid carrier before launch, including a cropped prop-only read", () => {
  const row: Reader.IAction = {
    performer: "a", action: "serve", program: "serve", role: null, overlay: null,
    occurrence: { root: "serve", path: ["throw"], iterations: [] },
    entry: 0, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
    interval: { start: 0, end: 2 }, decisive: 1, requested: undefined,
    instants: [{ name: "go", filmSecond: 1 }], events: [],
  };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "test" }, environment: undefined,
    performers: [], simulations: [], groupContacts: [], forces: [],
    props: [{ id: "ball", points: {}, frame: identity, held: { subject: "a", side: "right", site: "handle" } }],
    timing: {
      interval: row.interval, actions: [row], performers: ["a"],
      calls: [{ index: 0, ordinal: 0, action: row.action }], events: [], cues: [], interactions: [], tracks: [],
      humans: [{ row, parts: [{ type: "custodyLaunch", props: { time: "go", sides: ["right"], prop: "ball",
        aim: { type: "velocity", velocity: { x: 2, y: 0, z: 0 } } } }] }],
    },
  };
  const rig: IRig = { parents: new Map([["rightHand", null]]),
    sites: new Map([["gripRight", { bone: "rightHand", frame: identity }]]) };
  const actor: Reader.ISubject = {
    id: "a", root: { position: { x: 3, y: 0, z: 0 }, rotation }, motion: null, placement: null,
    bones: K.indexResolvedBones([{ bone: "rightHand", localRotation: rotation, worldRotation: rotation,
      worldPosition: { x: 1, y: 2, z: 1 } }]),
    frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [],
    travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
  const source = {
    performers: [actor], plans: [prepareRootTracks(actor, [], [], row.interval, [], rig)],
    rigs: new Map([["a", rig]]), pending: new Set<never>(), simulations: [], recording: false, domains: false,
    props: { declarations: snapshot.props, sites: new Map([["ball", new Map([["handle", identity]])]]) },
  };
  const result = bindKinematicReader(snapshot, { performers: [], interval: { start: 0.5, end: 1.5 } }, source);
  assert.ok(result.success);
  const reader = result.value;
  assert.deepEqual(reader.custody.map((c) => c.interval), [{ start: 0, end: 1 }]);
  assert.deepEqual(reader.interactions.map((i) => [i.kind, i.filmSecond]), [["release", 1]]);
  const before = { filmSecond: 1, side: "left" } as const;
  const after = { filmSecond: 1, side: "right" } as const;
  for (const instant of [after, before, after, before]) {
    const sample = reader.read(instant);
    assert.ok(sample.success);
    assert.equal(sample.value.performers.length, 0);
    assert.equal(sample.value.inHand.length, instant.side === "left" ? 1 : 0);
    assert.equal(sample.value.flights.length, instant.side === "left" ? 0 : 1);
    const prop = reader.prop("ball", instant);
    assert.ok(prop.success && vclose(prop.value.position, { x: 4, y: 2, z: 1 }, 0));
  }
  const bounds = new MotionEnvelope(source.plans, snapshot.selection, reader);
  assert.equal(bounds.propSpeed("ball", 0.75, 1.25), null);
  assert.equal(bounds.propSpeed("ball", 1, 1), 2);
  const dy = Gravity.down().y * 0.5;
  const endSpeed = Math.sqrt(4 + dy * dy);
  assert.ok(Math.abs(bounds.propSpeed("ball", 1, 1.5)! - endSpeed) <= Number.EPSILON * endSpeed);
  assert.equal(bounds.propSpeed("ball", 1, 2), null);
  const advanced = reader.prop("ball", { filmSecond: 1.5 });
  assert.ok(advanced.success && advanced.value.position.x === 5);
  const clipped = bindKinematicReader(snapshot, { interval: { start: 1.25, end: 1.5 } }, source);
  assert.ok(clipped.success);
  assert.deepEqual(clipped.value.prop("ball", { filmSecond: 1.5 }), advanced);
});

test("keypoints demand retains resolved bones across bindKinematicReader and selectWindow", () => {
  const interval = { start: 0, end: 1 };
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "keypoints" }, environment: undefined,
    performers: [], simulations: [], groupContacts: [], forces: [], props: [],
    timing: { interval, actions: [], performers: ["a"], calls: [], events: [], cues: [], interactions: [], tracks: [] },
  };
  const rig: IRig = { parents: new Map([["hips", null]]), sites: new Map() };
  const bones = K.indexResolvedBones([{
    bone: "hips", localRotation: rotation, worldRotation: rotation, worldPosition: { x: 0, y: 1, z: 0 },
  }]);
  const actor: Reader.ISubject = {
    id: "a", root: identity, motion: { expression: null, pose: { skeleton: "body", root: null, joints: [] } },
    placement: null, bones, frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null,
    limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
  const baseBinding = {
    performers: [actor], plans: [prepareRootTracks(actor, [], [], interval, [], rig)],
    rigs: new Map([["a", rig]]), pending: new Set<never>(), simulations: [], domains: false,
    props: { declarations: [], sites: new Map() },
  };

  const withKeypoints = bindKinematicReader(snapshot, { keypoints: ["a"] }, { ...baseBinding, recording: false });
  assert.ok(withKeypoints.success);
  const sampleWith = withKeypoints.value.read({ filmSecond: 0.5 });
  assert.ok(sampleWith.success && sampleWith.value.performers[0]!.bones !== null);

  const withoutKeypoints = bindKinematicReader(snapshot, {}, { ...baseBinding, recording: false });
  assert.ok(withoutKeypoints.success);
  const sampleWithout = withoutKeypoints.value.read({ filmSecond: 0.5 });
  assert.ok(sampleWithout.success && sampleWithout.value.performers[0]!.bones === null);

  const recorded = bindKinematicReader(snapshot, {}, { ...baseBinding, recording: true });
  assert.ok(recorded.success);
  const projected = selectWindow(recorded.value, { keypoints: ["a"] }, true, false);
  assert.ok(projected.success);
  const sampleProjected = projected.value.read({ filmSecond: 0.5 });
  assert.ok(sampleProjected.success && sampleProjected.value.performers[0]!.bones !== null);
  const stripped = selectWindow(recorded.value, {}, true, false);
  assert.ok(stripped.success);
  const sampleStripped = stripped.value.read({ filmSecond: 0.5 });
  assert.ok(sampleStripped.success && sampleStripped.value.performers[0]!.bones === null);

  const framed = selectWindow(recorded.value, {
    performers: ["a"],
    frames: [{ type: "joint", performer: "a", path: ["hips"] }],
  }, true, false);
  assert.ok(framed.success);
  const sampleFramed = framed.value.read({ filmSecond: 0.5 });
  assert.ok(sampleFramed.success);
  assert.deepEqual(sampleFramed.value.performers[0]!.frames.map((row) => row.path), [["hips"]]);
  assert.equal(sampleFramed.value.performers[0]!.frames[0]!.world.translation.y, 1);
});

test("cloneSubjectSample matches structuredClone bit-for-bit and isolates nested buffers", () => {
  const bones = K.indexResolvedBones([{
    bone: "hips", localRotation: rotation, worldRotation: rotation, worldPosition: { x: 0.1, y: 0.95, z: -0.2 },
  }]);
  const sample: Reader.ISubject = {
    id: "a",
    placement: null,
    root: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    frames: [{
      type: "joint", performer: "a", path: ["hips"],
      world: { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    }],
    bones,
    polygon: [{ bone: "hips", position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }],
    motion: {
      pose: {
        skeleton: "body",
        root: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
        joints: [{ bone: "spine", flexion: 5, abduction: null, twist: -3 }],
        helpers: [{ bone: "tongueBlade", flexion: 1, abduction: 0, twist: 0, translation: { x: 0, y: 0.01, z: 0 }, scale: null }],
        compression: 0.02,
      },
      expression: { preset: "neutral", intensity: 0.5, blendshapes: [{ channel: "jawOpen", weight: 0.2 }] },
    },
    clinical: null,
    velocity: { x: 0.5, y: 0, z: -0.5 },
    angularVelocity: { x: 0, y: 0.1, z: 0 },
    surfaces: [],
    bindings: [],
    travel: [{ joint: "slider", channel: "slider", unit: "m", value: 0.25, rate: 0.1, driven: true }],
    limbs: [{
      limb: "rightArm", action: "reach", reach: "exact", branch: 0, swivel: 12, twist: -4,
      requested: identity, actual: identity, positionErrorMetres: 0.0001, orientationErrorDegrees: 0.2,
      contacts: [{ requested: { x: 0, y: 1, z: 0 }, actual: { x: 0, y: 1, z: 0 }, errorMetres: 0, boundMetres: 0.005 }],
      limits: [{ joint: "rightHand", axis: "flexion", requestedDegrees: 10, appliedDegrees: 10, actualDegrees: 10, excessDegrees: 0 }],
    }],
    layers: [],
    coverage: null,
  };
  const cloned = cloneSubjectSample(sample);
  assert.deepEqual(cloned, structuredClone(sample));
  // Mutating nested fields on the clone must never alias the source.
  (cloned.root.position as { x: number }).x = 99;
  (cloned.bones![0]!.worldPosition as { y: number }).y = 99;
  assert.notEqual(cloned.frames[0]!.path, sample.frames[0]!.path);
  (cloned.frames[0]!.world.translation as { x: number }).x = 99;
  cloned.motion!.pose.joints[0]!.flexion = 99;
  cloned.motion!.expression!.blendshapes![0]!.weight = 0.99;
  (cloned.polygon![0]!.position as { x: number }).x = 99;
  (cloned.travel[0] as { value: number }).value = 99;
  (cloned.limbs[0]!.contacts[0]!.actual as { z: number }).z = 99;
  assert.equal(sample.root.position.x, 1);
  assert.equal(sample.bones![0]!.worldPosition.y, 0.95);
  assert.equal(sample.frames[0]!.world.translation.x, 1);
  assert.equal(sample.motion!.pose.joints[0]!.flexion, 5);
  assert.equal(sample.motion!.expression!.blendshapes![0]!.weight, 0.2);
  assert.equal(sample.polygon![0]!.position.x, 0);
  assert.equal(sample.travel[0]!.value, 0.25);
  assert.equal(sample.limbs[0]!.contacts[0]!.actual.z, 0);
});

import { vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { MotionEnvelope } from "./MotionEnvelope";
import { bindKinematicReader } from "./bindKinematicReader";
import { prepareRootTracks } from "./prepareRootTracks";
import type { IRig } from "./retainedRigs";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const identity = { position: { x: 0, y: 0, z: 0 }, rotation };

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

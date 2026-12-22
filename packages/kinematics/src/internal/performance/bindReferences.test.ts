import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { bindReferences } from "./bindReferences";
import type { IKinematicBinding } from "./IKinematicBinding";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { prepareActorReads } from "./prepareActorReads";
import { prepareRootTracks } from "./prepareRootTracks";
import type { IRig } from "./retainedRigs";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const identity = { position: { x: 0, y: 0, z: 0 }, rotation };
const interval = { start: 0, end: 2 };

function bind(...humans: readonly IHumanAction[]) {
  const names = ["a", "b"];
  const rig: IRig = { parents: new Map([["rightHand", null]]),
    sites: new Map([["gripRight", { bone: "rightHand", frame: identity }]]) };
  const performers = names.map((id): Reader.ISubject => ({
    id, root: identity, motion: null, placement: null,
    bones: K.indexResolvedBones([{ bone: "rightHand", localRotation: rotation, worldRotation: rotation,
      worldPosition: { x: 1, y: 2, z: 1 } }]),
    frames: [], clinical: null, polygon: null, velocity: null, angularVelocity: null, limbs: [],
    travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  }));
  const props = names.map((id) => ({ id: "ball-" + id, points: {}, frame: identity,
    held: { subject: id, side: "right" as const, site: "handle" } }));
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "refusal" }, environment: undefined,
    performers: [], simulations: [], groupContacts: [], forces: [], props,
    timing: { interval, humans, actions: humans.map(({ row }) => row), performers: names,
      calls: [], events: [], cues: [], interactions: [], tracks: [] },
  };
  const binding: IKinematicBinding = {
    performers, plans: performers.map((actor) => prepareRootTracks(actor, [], [], interval, [], rig)),
    rigs: new Map(names.map((id) => [id, rig])), pending: new Set(humans.flatMap(({ parts }) => parts)),
    simulations: [], recording: false, domains: false,
    props: { declarations: props, sites: new Map(props.map(({ id }) => [id, new Map([["handle", identity]])])) },
  };
  const result = bindReferences({ snapshot, demand: {}, binding, reads: prepareActorReads(binding), faces: new Map() });
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
  return result.value;
}

/** An action that throws the ball of its performer at one second. */
function serve(performer: string, ...more: readonly IHumanAction.Part[]): IHumanAction {
  return {
    row: {
      performer, action: "serve", program: "serve", role: null, overlay: null,
      occurrence: { root: "serve", path: [performer], iterations: [] },
      entry: 0, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
      interval, decisive: 1, requested: undefined, instants: [{ name: "go", filmSecond: 1 }], events: [],
    },
    parts: [{ type: "custodyLaunch", props: { time: "go", sides: ["right"], prop: "ball-" + performer,
      aim: { type: "velocity", velocity: { x: 2, y: 0, z: 0 } } } }, ...more],
  };
}

/** A precision grip on the performer's own body, which no law binds. */
const unbound: IHumanAction.Part = { type: "gripOn", props: {
  side: "left", time: "go", grip: "precision", target: { type: "site", site: "sternum" },
} };

test("an action that a late law refuses leaves nothing of what an early law had bound for it", () => {
  const { value, refusals } = bind(serve("a", unbound), serve("b"));
  assert.deepEqual(refusals.map(({ performer, action, errors }) => [performer, action, errors.map((error) => error.value)]),
    [["a", "serve", ["grip"]]]);
  assert.deepEqual(value.snapshot.timing.humans?.map(({ row }) => row.performer), ["b"]);
  // The throw of the refused action is undone with it: that hand keeps its ball.
  assert.deepEqual(value.held.custody.map((row) => [row.prop, row.interval]),
    [["ball-a", interval], ["ball-b", { start: 0, end: 1 }]]);
});

test("a performance without a fault is bound in full, and one with nothing to play still stands", () => {
  const whole = bind(serve("a"), serve("b"));
  assert.deepEqual(whole.refusals, []);
  assert.deepEqual(whole.value.held.custody.map((row) => row.interval.end), [1, 1]);
  const empty = bind(serve("a", unbound), serve("b", unbound));
  assert.deepEqual(empty.refusals.map(({ performer }) => performer), ["a", "b"]);
  assert.deepEqual(empty.value.snapshot.timing.humans, []);
  assert.deepEqual(empty.value.held.custody.map((row) => row.interval), [interval, interval]);
});

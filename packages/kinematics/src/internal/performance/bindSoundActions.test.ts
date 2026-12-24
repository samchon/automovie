import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { bindSoundActions } from "./bindSoundActions";
import { prepareRootTracks } from "./prepareRootTracks";
import type { IRetainedProps } from "./retainedProps";
import type { Rigs } from "./retainedRigs";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const interval = { start: 0, end: 8 };

function frame(x: number, y: number, z: number): Frame {
  return { position: { x, y, z }, rotation };
}

const actor: Reader.ISubject = {
  id: "a", root: frame(0, 0, 0), motion: null, placement: null, frames: [], clinical: null,
  polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [],
  coverage: null, surfaces: [], bindings: [],
  bones: K.indexResolvedBones([
    { bone: "rightHand", worldPosition: frame(-0.25, 1, 0).position, worldRotation: rotation, localRotation: rotation },
    { bone: "leftHand", worldPosition: frame(0.25, 1, 0).position, worldRotation: rotation, localRotation: rotation },
  ]),
};
const rigs: Rigs = new Map([["a", { parents: new Map(), sites: new Map([
  ["gripLeft", { bone: "leftHand" as const, frame: frame(0, 0, 0) }],
  ["gripRight", { bone: "rightHand" as const, frame: frame(0, 0, 0) }],
]) }]]);
const props: IRetainedProps = {
  declarations: [
    { id: "box", points: {}, frame: frame(0, 0, 0), held: { subject: "a", side: "right", site: "R" } },
    { id: "rack", points: {}, frame: frame(0, 0, 0), held: { subject: "a", side: "left", site: "handle" } },
    { id: "cup", points: {}, frame: frame(1, 1, 0) },
  ],
  sites: new Map([
    ["box", new Map([["R", frame(0, 0, 0)]])], ["cup", new Map([["R", frame(0, 0, 0)]])],
    ["rack", new Map([["handle", frame(0, 0, 0)], ["slot", frame(0, 0, 1)]])],
  ]),
};

function action(name: string, start: number, end: number, parts: IHumanAction.Part[]): IHumanAction {
  return { parts, row: {
    performer: "a", action: name, program: name, occurrence: { root: name, path: [], iterations: [] },
    role: null, overlay: null, entry: start, interval: { start, end }, decisive: null,
    requested: undefined, entryBase: null, exitBase: null, defaults: [], variations: [], events: [],
    instants: [{ name: "start", filmSecond: start }, { name: "end", filmSecond: end }],
  } };
}

function seat(name: string, start: number, site: string): IHumanAction {
  return action(name, start, start + 1, [{ type: "custodyTransfer", props: {
    prop: "box", to: { type: "mount", entity: "rack", site }, time: "end",
  } }]);
}

function bind(humans: readonly IHumanAction[]) {
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "stage" }, environment: undefined,
    performers: [], simulations: [], groupContacts: [], forces: [], props: props.declarations,
    timing: { interval, humans, actions: humans.map(({ row }) => row), performers: ["a"],
      calls: [], events: [], cues: [], interactions: [], tracks: [] },
  };
  return bindSoundActions(snapshot, {}, {
    performers: [actor], plans: [prepareRootTracks(actor, [], [], interval, [], rigs.get("a"))], rigs, props,
    pending: new Set(), simulations: [], recording: false, domains: false,
  });
}

test("one run names every refused action and plays the others", () => {
  const take = action("take", 4, 5, [{ type: "gripOn", props: {
    target: { type: "site", entity: "cup", site: "nowhere" }, side: "right", time: "end", take: true,
  } }]);
  const drop = action("drop", 5, 6, [{ type: "custodyLoose", props: {
    prop: "cup", time: "end", speed: 1, line: { type: "own", from: "R", to: "R" },
  } }]);
  const result = bind([seat("miss", 0, "nowhere"), seat("seat", 2, "slot"), take, drop]);
  assert.ok(result.success);
  const { errors, reader, snapshot } = result.value;
  const own = (name: string) => errors.filter(({ segments, reason }) =>
    segments.includes(name) || reason.startsWith(`Action "${name}" of a`));
  for (const name of ["miss", "take", "drop"]) assert.ok(own(name).length);
  assert.equal(own("miss").length + own("take").length + own("drop").length, errors.length);
  // The drop fails only because the cup was never taken.
  const cause = 'The refused action "take" of a leaves "cup" where it was.';
  assert.deepEqual(errors.map(({ reason }) => reason.includes(cause)), errors.map((error) => own("drop").includes(error)));
  assert.deepEqual(snapshot.timing.humans?.map(({ row }) => row.action), ["seat"]);
  assert.deepEqual(reader.custody.filter(({ prop }) => prop === "box").map(({ carrier, interval: { start } }) => [carrier, start]),
    [["a", 0], ["rack", 3]]);
});

test("a run without a refusal binds once and reports none", () => {
  const result = bind([seat("seat", 2, "slot")]);
  assert.ok(result.success);
  assert.deepEqual(result.value.errors, []);
});

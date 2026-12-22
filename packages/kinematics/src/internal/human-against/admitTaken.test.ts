import type {
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { IRetainedProps } from "../performance/retainedProps";
import { admitTaken } from "./admitTaken";

const zero: Vector = { x: 0, y: 0, z: 0 };
const origin: Frame = { position: zero, rotation: { ...zero, w: 1 } };
const tip: Frame = { ...origin, position: { ...zero, z: 2 } };
const attack: Performance.IActionKey = { performer: "a", action: "attack" };
const block: Performance.IActionKey = { performer: "b", action: "block" };
const interval = { start: 0, end: 2 };

function action(key: Performance.IActionKey, start: number, end: number): Reader.IAction {
  return { ...key, program: "duel", occurrence: { root: "duel", path: [key.action], iterations: [] },
    role: null, overlay: null, entry: start, interval: { start, end }, entryBase: "standing", exitBase: "standing",
    defaults: [], variations: [], requested: undefined, decisive: 1, events: [],
    instants: [{ name: "meet", filmSecond: 1 }, { name: "end", filmSecond: end }] };
}

const strike: IStrikeLocator = {
  row: action(attack, 0, 1), contact: 1, taken: true, struck: { type: "world", transform: tip },
  tool: { prop: "sword", from: "handle", tip: "point", side: "right" },
  point: { bone: "rightHand", side: "right", frame: tip, axis: "z", velocity: { ...zero, z: 1 },
    effector: { type: "held", prop: "sword", site: "point" } },
};
const parry: IStrikeLocator = {
  row: action(block, 0, 2), tool: { prop: "foil", from: "handle", tip: "point", side: "right" },
};
const reach: IHumanAction.Part = {
  type: "reachArm", props: { side: "right", stages: [{ type: "goal", start: "meet", end: "end",
    goal: { effector: { type: "held", prop: "foil", axis: { from: "handle", to: "point" }, along: 0.75 },
      target: { type: "against", part: "wielded", against: attack, share: 0.25 }, track: "live" } }] },
};
const grip: Reader.ICustody = { carrier: "a", prop: "sword", site: "gripRight", bone: "rightHand",
  interval, moving: false, frame: origin };
const foil: Reader.ICustody = { ...grip, carrier: "b", prop: "foil" };

function fitted(key: Performance.IActionKey, gap: number, bound: number | null): Reader.ISubject {
  const root: Frame = key === attack ? origin : { ...origin, position: { ...zero, x: gap, z: -1 } };
  const point: Vector = key === attack ? tip.position : { ...zero, z: 0.5 };
  const limb: Reader.ILimb = {
    action: key.action, limb: "rightArm", reach: "exact", branch: 0, swivel: 0, twist: null,
    requested: root, actual: root, positionErrorMetres: 0, orientationErrorDegrees: 0, limits: [],
    contacts: [{ requested: point, actual: { ...point, x: root.position.x }, errorMetres: root.position.x,
      boundMetres: key === attack ? null : bound }],
  };
  return { id: key.performer, root, bones: null, motion: null, placement: null, frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [limb], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [] };
}

interface IDuel {
  locators?: readonly IStrikeLocator[];
  custody?: readonly Reader.ICustody[];
  stages?: readonly IHumanAction.Part[];
  takenBy?: Performance.IActionKey | null;
  entry?: number;
  gap?: number;
  bound?: number | null;
  intervening?: boolean;
}

function duel({
  locators = [strike, parry], custody = [grip, foil], stages = [reach], takenBy = block, entry = 1,
  gap = 0, bound = null, intervening = false,
}: IDuel) {
  const humans: IHumanAction[] = [{ row: strike.row, parts: [] }, { row: parry.row, parts: stages }];
  if (intervening) humans.push({ row: action({ ...attack, action: "guard" }, 1, entry), parts: [] });
  if (takenBy) humans.push({ row: action({ ...attack, action: "follow" }, entry, 2), parts: [
    { type: "entered", props: { require: { held: [{ prop: "sword", side: "right", takenBy }] } } },
  ] });
  const actions = humans.map(({ row }) => row);
  const snapshot: IPerformanceSnapshot = {
    selection: { target: "performance", id: "duel" }, performers: [], simulations: [], props: [], forces: [],
    groupContacts: [], environment: undefined,
    timing: { interval, humans, actions, performers: ["a", "b"], tracks: [], calls: [], cues: [], events: [], interactions: [] },
  };
  const props: IRetainedProps = {
    declarations: ["sword", "foil"].map((id) => ({ id, frame: origin, points: {} })),
    sites: new Map(["sword", "foil"].map((id) => [id, new Map([["handle", origin], ["point", tip]])])),
    carrier: (_id, site, _instant, actor) => site === "gripRight" ? actor?.root : undefined,
  };
  let reads: number = 0;
  const reader = preparePerformanceReader({ actions, custody, cues: [], events: [], contacts: [],
    interactions: [], simulations: [] }, interval, (instant) => {
    ++reads;
    assert.equal(instant.side, "left");
    assert.equal(instant.filmSecond, 1);
    return { success: true, value: { filmSecond: 1, performers: [fitted(attack, 0, null), fitted(block, gap, bound)],
      shapes: [], flights: [], inHand: [], effects: [], groupContacts: [] } };
  }, undefined, props);
  const { refusals } = admitTaken(snapshot, reader, locators);
  return { refused: refusals.map(({ action: name }) => name), reads };
}

test("one incoming pose witnesses the meeting away from both tips without transferring either grip", () => {
  const { refused, reads } = duel({});
  assert.deepEqual(refused, []);
  assert.equal(reads, 1);
  assert.deepEqual(duel({ takenBy: null }).refused, []);
  assert.deepEqual(duel({ gap: 1 / 128, bound: 1 / 128 }).refused, []);
  // Without its witness the attack goes, and so does the action that enters with the grip it left.
  assert.deepEqual(duel({ gap: 1 / 128, bound: 1 / 256 }).refused, ["attack", "follow"]);
  assert.deepEqual(duel({ gap: Number.EPSILON }).refused, ["attack", "follow"]);
});

test("a take needs a permitted landing and one matching active parry even without a following action", () => {
  for (const options of [
    { stages: [], takenBy: null }, { stages: [reach, reach] }, { locators: [strike] },
    { locators: [{ ...strike, taken: undefined }, parry] },
    { locators: [strike, { ...parry, tool: { ...parry.tool!, tip: "other" } }] },
    { takenBy: { ...block, action: "other" } },
  ]) assert.notEqual(duel(options).refused.length, 0);
});

test("entry cannot anticipate the stop, skip an intervening action, regrip or change hands", () => {
  assert.deepEqual(duel({ entry: 0.5 }).refused, ["follow"]);
  assert.deepEqual(duel({ entry: 1.5, intervening: true }).refused, ["follow"]);
  assert.deepEqual(duel({ takenBy: null, custody: [{ ...grip, interval: { start: 0, end: 1 } }, foil] }).refused, ["attack"]);
  for (const carrier of ["a", "b"]) {
    const before: Reader.ICustody = { ...grip, interval: { start: 0, end: 1.25 } };
    const after: Reader.ICustody = { ...grip, carrier, interval: { start: 1.25, end: 2 } };
    assert.notEqual(duel({ entry: 1.5, custody: [before, after, foil] }).refused.length, 0);
  }
});

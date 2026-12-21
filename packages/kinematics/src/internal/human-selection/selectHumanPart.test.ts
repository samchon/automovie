import type { IAutoMovieMotionHumanOperand as Operand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "./IHumanSelection";
import { prepareHumanSelection } from "./prepareHumanSelection";
import { selectHumanPart } from "./selectHumanPart";
import { selectHumanBinding } from "./selectHumanBinding";

const occurrence = { root: "care", path: ["work"], iterations: [] };
const left: Operand = { type: "custodyCradle", props: { prop: "load", crook: "left", time: "held" } };
const right: Operand = { type: "custodyCradle", props: { prop: "load", crook: "right", time: "held" } };
const cradle: Operand = { type: "sided", by: { type: "holder", prop: "load" }, left, right };
const cover: Operand = { type: "freeHand", side: "right",
  operation: { type: "cue", props: { entity: "peer", name: "wave", time: "end" } } };
const carry: Operand = { type: "holdsProp", prop: "load", side: "right", operation: right };
const take: Operand = { type: "gripOn", props: {
  target: { type: "site", entity: "load", site: "handle" }, side: "right", time: "close", take: true,
} };

function action(parts: readonly IHumanAction.Part[], end: number = 3): IHumanAction {
  return { parts, row: {
    performer: "actor", action: "before", occurrence, program: "care", role: null, overlay: null,
    entry: 0, interval: { start: 0, end }, entryBase: null, exitBase: null, requested: undefined,
    defaults: [], variations: [], events: [], decisive: null,
    instants: ["start", "close", "open", "end"].map((name, filmSecond) => ({ name, filmSecond })),
  } };
}

function entry(start: number, previous: readonly IHumanAction[], held = false): IHumanSelection {
  return prepareHumanSelection({
    start, previous, performer: "actor", action: "care", occurrence,
    performers: [{ id: "actor" }, { id: "peer" }],
    props: [{ id: "load", held: held ? { subject: "actor", side: "left", site: "strap" } : undefined }],
    draw: () => assert.fail("Unexpected trial"), against: () => assert.fail("Unexpected peer read"),
  });
}

test("an initial grip and a later closure select the carrying hand and refuse an ambiguous crook", () => {
  const previous = [action([take])];
  assert.equal(selectHumanPart(cradle, entry(0, previous, true)).value, left);
  const joined: IHumanSelection = entry(1, previous, true);
  const ambiguous = selectHumanPart(cradle, joined);
  assert.ok(!ambiguous.success);
  assert.equal(ambiguous.errors[0]!.kind, "side");
  assert.equal(selectHumanPart(carry, joined).value, right);
  const explicit: Operand = { type: "sided", left, right, by: {
    type: "holder", prop: "load", otherwise: { type: "dominant", limb: "hand" },
  } };
  assert.equal(selectHumanPart(explicit, joined).value, right);
  const absent = selectHumanPart({ ...explicit, by: {
    type: "holder", prop: "missing", otherwise: { type: "dominant", limb: "hand" },
  } }, joined);
  assert.ok(!absent.success);
  assert.equal(absent.errors[0]!.kind, "participant");
});

test("the hand is released at transfer, unless the played prefix ends before the transfer", () => {
  const mount: Operand = { type: "custodyTransfer", props: {
    prop: "load", to: { type: "mount", entity: "rack", site: "hook" }, time: "open",
  } };
  const previous = [action([take, mount])];
  assert.equal(selectHumanPart(cradle, entry(1, previous)).value, right);
  assert.equal(selectHumanPart(cover, entry(1, previous)).value, undefined);
  assert.equal(selectHumanPart(carry, entry(2, previous)).value, undefined);
  assert.equal(selectHumanPart(cover, entry(2, previous)).value, cover.operation);
  assert.equal(selectHumanPart(carry, entry(2, [action([take, mount], 1)])).value, right);
});

test("a stationary handle and a bearing hand block a gesture on the incoming limit without taking custody", () => {
  const contacts: Operand[] = [
    { type: "gripOn", props: { ...take.props, take: false, release: "open" } },
    { type: "support", props: { contacts: [
      { effector: { type: "hand", side: "right" }, start: "close", end: "open" },
    ] } },
    { type: "support", props: { stances: [
      { time: "close", contacts: [{ effector: { type: "hand", side: "right" } }] },
      { time: "open", contacts: [{ effector: { type: "foot", side: "left" } }] },
    ] } },
    { type: "contact", props: {
      kind: "bear", part: "rightHand", support: { kind: "ground" }, start: "close", end: "open",
    } },
  ];
  for (const part of contacts) {
    const previous = [action([part])];
    assert.equal(selectHumanPart(cover, entry(1, previous)).value, cover.operation);
    assert.equal(selectHumanPart(cover, entry(2, previous)).value, undefined);
    assert.equal(selectHumanPart(cover, entry(3, previous)).value, cover.operation);
    assert.equal(selectHumanPart(carry, entry(2, previous)).value, undefined);
  }
  const stationary: Operand = { type: "gripOn", props: { ...take.props, take: false } };
  const state: IHumanSelection = entry(3, [action([stationary])]);
  assert.equal(selectHumanPart(cover, state).value, undefined);
  assert.equal(selectHumanPart(carry, state).value, undefined);
});

test("a second hand gripping an already carried prop keeps its support into the next action", () => {
  const support: Operand = { type: "gripOn", props: { ...take.props, take: false } };
  const held: IHumanSelection = entry(4, [action([support])], true);
  assert.equal(selectHumanPart({ ...carry, otherwise: take }, held).value, right);
  assert.equal(selectHumanPart({ ...carry, otherwise: take }, entry(4, [], true)).value, take);
});

test("stance side selection resolves lead and rear feet from staggered, rotated, lifted, and level stances", () => {
  const lead: Operand = { type: "sided", by: { type: "stance", foot: "lead" }, left, right };
  const rear: Operand = { type: "sided", by: { type: "stance", foot: "rear" }, left, right };
  const withFallback: Operand = {
    type: "sided",
    by: { type: "stance", foot: "lead", otherwise: { type: "dominant", limb: "foot" } },
    left, right,
  };
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const yaw180 = { x: 0, y: 1, z: 0, w: 0 };

  // Level stance at spawn refuses without fallback and uses otherwise when supplied.
  const level = entry(0, []);
  const refused = selectHumanPart(lead, level);
  assert.ok(!refused.success && refused.errors[0]!.kind === "side");
  assert.equal(selectHumanPart(withFallback, level).value, right);

  // Orthodox support (left +40 mm forward, right -40 mm back) selects left lead, right rear.
  const orthodox: Operand = { type: "support", props: { contacts: [
    { effector: { type: "foot", side: "left" }, start: "close", target: {
      type: "offset", of: { type: "root" }, transform: { position: { x: 0.14, y: 0, z: 0.04 }, rotation: identity },
    } },
    { effector: { type: "foot", side: "right" }, start: "open", target: {
      type: "offset", of: { type: "root" }, transform: { position: { x: -0.14, y: 0, z: -0.04 }, rotation: identity },
    } },
  ] } };
  const rotatedState = prepareHumanSelection({
    start: 3, previous: [action([orthodox])], performer: "actor", action: "care", occurrence,
    performers: [{ id: "actor" }], props: [], spawn: () => ({ position: { x: 1, y: 0, z: -2 }, rotation: yaw180 }),
    draw: () => assert.fail("Unexpected trial"), against: () => assert.fail("Unexpected peer read"),
  });
  assert.equal(selectHumanPart(lead, rotatedState).value, left);
  assert.equal(selectHumanPart(rear, rotatedState).value, right);

  // Southpaw footwork step (right foot ahead) selects right lead, left rear.
  const southpaw: Operand = { type: "footwork", props: {
    start: "start", end: "end", lift: 0.04,
    steps: [{ side: "right", leave: "start", time: "close", target: {
      type: "offset", of: { type: "root" }, transform: { position: { x: -0.14, y: 0, z: 0.12 }, rotation: identity },
    } }],
  } };
  assert.equal(selectHumanPart(lead, entry(3, [action([southpaw])])).value, right);
  assert.equal(selectHumanPart(rear, entry(3, [action([southpaw])])).value, left);

  // A lifted foot leads a bearing foot even when feet were previously level.
  const liftedRight: Operand = { type: "support", props: { contacts: [
    { effector: { type: "foot", side: "left" } },
    { effector: { type: "foot", side: "right" }, end: "close" },
  ] } };
  assert.equal(selectHumanPart(lead, entry(2, [action([liftedRight])])).value, right);
  assert.equal(selectHumanPart(rear, entry(2, [action([liftedRight])])).value, left);
  assert.equal(entry(2, [action([liftedRight])]).oneFooted?.("actor"), true);
  assert.equal(entry(3, [action([southpaw])]).oneFooted?.("actor"), false);
  const lifted: Operand = { type: "sided", by: {
    type: "lifted", otherwise: { type: "dominant", limb: "foot", other: true },
  }, left, right };
  assert.equal(selectHumanPart(lifted, entry(2, [action([liftedRight])])).value, right);
  assert.equal(selectHumanPart(lifted, entry(3, [action([southpaw])])).value, left);
  const choice = { instead: { when: { type: "oneFooted" }, play: { decisive: "recover" } } } as const;
  assert.equal(selectHumanBinding(choice, entry(2, [action([liftedRight])])).value?.decisive, "recover");
  assert.equal(selectHumanBinding(choice, entry(3, [action([southpaw])])).value?.decisive, undefined);

  // Proportional foot targets stated in body-measure shares resolve lead/rear accurately.
  const proportionalOrthodox: Operand = { type: "footwork", props: {
    start: "start", end: "end", lift: 0.05,
    steps: [
      {
        side: "right", leave: "start", time: "close",
        target: {
          type: "proportional", of: { type: "root" }, axes: "stance",
          toward: { type: "site", entity: "peer", site: "face" },
          x: { shares: { hipHalfWidth: -1 } },
          z: { shares: { shoulderHalfWidth: -1.15 } },
        },
      },
      {
        side: "left", leave: "close", time: "open",
        target: {
          type: "proportional", of: { type: "root" }, axes: "stance",
          toward: { type: "site", entity: "peer", site: "face" },
          x: { shares: { hipHalfWidth: 1 } },
          z: { shares: { shoulderHalfWidth: 1.15 } },
        },
      },
    ],
  } };
  const measuredState = prepareHumanSelection({
    start: 3, previous: [action([proportionalOrthodox])], performer: "actor", action: "care", occurrence,
    performers: [{ id: "actor" }, { id: "peer" }], props: [],
    body: () => ({
      rig: {
        parents: new Map(),
        sites: new Map(),
        measures: new Map([["hipHalfWidth", 0.12], ["shoulderHalfWidth", 0.2]]),
      },
      joints: [],
    }),
    station: (id, site) => id === "peer" && site === "face"
      ? { position: { x: 0, y: 1.6, z: 1.2 }, rotation: identity } : undefined,
    draw: () => assert.fail("Unexpected trial"), against: () => assert.fail("Unexpected peer read"),
  });
  assert.equal(selectHumanPart(lead, measuredState).value, left);
  assert.equal(selectHumanPart(rear, measuredState).value, right);
});

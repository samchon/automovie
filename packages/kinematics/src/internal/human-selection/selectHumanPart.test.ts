import type { IAutoMovieMotionHumanOperand as Operand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IHumanSelection } from "./IHumanSelection";
import { prepareHumanSelection } from "./prepareHumanSelection";
import { selectHumanPart } from "./selectHumanPart";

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

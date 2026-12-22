import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type { IAutoMovieMotionHumanSupport, IAutoMovieRigidTransform } from "@automovie/interface";
import { test } from "vitest";

import type { IGaitContact } from "./IGaitContact";
import type { IGaitStance } from "./IGaitStance";
import { measureTransfer } from "./measureTransfer";
import { placeLevel } from "./placeLevel";
import { planTransfers } from "./planTransfers";
import { prepareGuide } from "./prepareGuide";

type Part = IAutoMovieMotionHumanSupport.Part;

const UNIT: number = 0.036;
const INCH: number = 0.0254;
function at(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return placeLevel({ x, y, z }, 0, { x: 0, y: 0, z: 0 });
}
const rest: Record<Part, IAutoMovieRigidTransform> = {
  leftFoot: at(0.1, 0, 0), rightFoot: at(-0.1, 0, 0),
  leftHand: at(0.25, 0.8, 0), rightHand: at(-0.25, 0.8, 0),
  leftKnee: at(0.1, 0.5, 0), rightKnee: at(-0.1, 0.5, 0),
  seat: at(0, 0.9, -0.15), back: at(0, 1.2, -0.15), front: at(0, 1.2, 0.1),
};
const stance: IGaitStance = {
  root: { position: { x: 0, y: 0.95, z: -0.05 }, heading: 0 },
  feet: { left: rest.leftFoot, right: rest.rightFoot },
};
const FEET: readonly { part: Part }[] = [{ part: "leftFoot" }, { part: "rightFoot" }];
const HANDS: readonly { part: Part }[] = [{ part: "leftHand" }, { part: "rightHand" }];
const KNEES: readonly { part: Part }[] = [{ part: "leftKnee" }, { part: "rightKnee" }];

type Stances = Parameters<typeof planTransfers>[0]["stances"];
function transfer(stances: Stances): ReturnType<typeof planTransfers> {
  return planTransfers({ entry: new Map<Part, IAutoMovieRigidTransform>([
    ["leftFoot", rest.leftFoot], ["rightFoot", rest.rightFoot]]), rest, stance, knee: 0.5, stances });
}
function answer(stances: Stances) {
  const result = transfer(stances);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function windows(contacts: readonly IGaitContact[], part: Part): [number, number][] {
  return contacts.filter((contact) => contact.effector === part).map(({ start, end }) => [start, end]);
}
function state(low: boolean, ...parts: Part[]) {
  return { parts: new Set<Part>(parts), low };
}

test("each body motion takes its published time, and the longest one governs", () => {
  const stand = state(false, "leftFoot", "rightFoot");
  const still: ReadonlyMap<Part, number> = new Map();
  for (const [to, down, up] of [
    [state(false, "leftFoot", "rightKnee"), 29, 31.9],
    [state(false, "leftKnee", "rightKnee"), 69.4, 76.7],
    [state(false, "leftFoot", "rightFoot", "seat"), 34.7, 43.4],
    [state(true, "leftFoot", "rightFoot", "leftHand"), 29, 31.9],
  ] as const) {
    assert.ok(nclose(measureTransfer({ from: stand, to, travels: still, turn: 0 })!, down * UNIT, 1e-12));
    assert.ok(nclose(measureTransfer({ from: to, to: stand, travels: still, turn: 0 })!, up * UNIT, 1e-12));
  }
  for (const [part, inches, units] of [
    ["leftHand", 6, 8], ["leftHand", 20, 16.7], ["leftFoot", 6, 7.1], ["leftFoot", 16, 19.1],
  ] as const) {
    const travels: ReadonlyMap<Part, number> = new Map([[part, inches * INCH]]);
    assert.ok(nclose(measureTransfer({ from: stand, to: stand, travels, turn: 0 })!, units * UNIT, 1e-12));
    // A quarter turn outlasts all but the longest step.
    assert.ok(nclose(measureTransfer({ from: stand, to: stand, travels, turn: -90 })!, Math.max(units, 18.6) * UNIT, 1e-12));
  }
  assert.equal(measureTransfer({ from: stand, to: state(false, "back"), travels: still, turn: 0 }), null);
});

test("hands go down with a bend and come up with a rise", () => {
  const { seconds, events, contacts, guide } = answer([{ contacts: FEET }, { contacts: [...FEET, ...HANDS] }, { contacts: FEET }]);
  const down = 29 * UNIT, up = 31.9 * UNIT;
  assert.ok(nclose(seconds, down + up, 1e-12));
  assert.deepEqual(events.map((event) => event.name), ["stance0", "bear1", "stance1", "stance2"]);
  assert.ok(nclose(events[1]!.second, down, 1e-12));
  assert.deepEqual(windows(contacts, "leftFoot"), [[0, seconds]]);
  // The hands leave when the rise begins.
  assert.deepEqual(windows(contacts, "leftHand"), [[down, down]]);
  assert.ok(contacts.filter((contact) => contact.effector.endsWith("Hand")).every((contact) => contact.place === null));
  assert.ok(vclose(prepareGuide(guide)(seconds / 2).position, stance.root.position, 1e-12));
});

test("an old bearing holds until every new one bears, at two thirds of the move", () => {
  const { seconds, contacts, events } = answer([{ contacts: [...KNEES, ...HANDS] }]);
  const landing = 69.4 * UNIT;
  assert.ok(nclose(seconds, landing * 1.5, 1e-12));
  assert.deepEqual(windows(contacts, "leftFoot"), [[0, landing]]);
  assert.deepEqual(windows(contacts, "rightKnee"), [[landing, seconds]]);
  assert.deepEqual(events.map((event) => event.name), ["bear0", "stance0"]);
  // Control: a declared duration holds, and the law gives only its set-down.
  const declared = answer([{ contacts: KNEES, duration: 3, event: "down" }]);
  assert.equal(declared.seconds, 3);
  assert.deepEqual(declared.events, [{ name: "bear0", second: 2 }, { name: "down", second: 3 }]);
});

test("a step leaves, rises for a third and carries the root with both soles", () => {
  const forward = [
    { part: "leftFoot", place: at(0.1, 0, 0.4), step: true }, { part: "rightFoot", place: at(-0.1, 0, 0.4), step: true },
  ] as const;
  const { contacts, events, end } = answer([
    { contacts: [forward[0], FEET[1]!], duration: 0.9 }, { contacts: [{ part: "leftFoot" }, forward[1]], duration: 0.9 }]);
  assert.deepEqual(windows(contacts, "leftFoot").map(([start]) => start), [0, 0.6]);
  assert.equal(windows(contacts, "leftFoot")[0]![1], 0);
  assert.ok(nclose(events.find((event) => event.name === "lift1")!.second, 1.2, 1e-12));
  assert.ok(vclose(end.position, { x: 0, y: 0.95, z: 0.35 }, 1e-12));
});

test("a turn brings the root to its heading", () => {
  const { seconds, guide, end } = answer([{ contacts: FEET, turn: 90 }]);
  assert.ok(nclose(seconds, 18.6 * UNIT, 1e-12));
  assert.ok(nclose(prepareGuide(guide)(seconds / 2).heading, 45, 1e-12));
  assert.ok(nclose(end.heading, 90, 1e-12));
});

test("a set-down outside its move is refused, and one inside holds", () => {
  const swap = { contacts: KNEES, duration: 2 };
  for (const bear of [2, 2.5]) assert.ok(!transfer([{ ...swap, bear }]).success);
  assert.ok(!transfer([{ contacts: FEET, duration: 2, bear: 1 }]).success);
  assert.ok(nclose(answer([{ ...swap, bear: 1.9 }]).events[0]!.second, 1.9, 1e-12));
  // Where nothing lets go, the set-down may close the move.
  assert.equal(answer([{ contacts: [...FEET, ...HANDS], duration: 2, bear: 2 }]).events[0]!.second, 2);
});

test("a move without a measured time asks for its duration", () => {
  const lie: readonly { part: Part }[] = [{ part: "back" }];
  const refused = transfer([{ contacts: FEET }, { contacts: lie }]);
  assert.ok(!refused.success);
  assert.match(refused.errors[0]!.reason, /lies down/);
  assert.ok(!transfer([{ contacts: FEET, posed: true }]).success);
  assert.equal(answer([{ contacts: FEET }, { contacts: lie, duration: 2 }]).seconds, 2);
  assert.equal(answer([{ contacts: FEET, posed: true, duration: 1 }]).seconds, 1);
});

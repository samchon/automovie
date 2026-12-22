import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { strokeAnchors } from "./strokeAnchors";

const instants = [
  { name: "start", filmSecond: 0 }, { name: "ready", filmSecond: 1 },
  { name: "recover", filmSecond: 4 }, { name: "end", filmSecond: 5 },
];
const mark = { type: "site", entity: "nail", site: "head" } as const;
const hammer = { type: "held", prop: "hammer", site: "face" } as const;
const pivot = { type: "pivot", goal: mark, about: "wrist", angle: 60 } as const;
const orbit = { type: "trace", effector: hammer, frame: mark, path: { type: "circle", radius: 0.1 } } as const;

function arm(stroke: typeof pivot | typeof orbit, count: number): IHumanAction.Part {
  return { type: "reachArm", props: { side: "right", stages: [
    { type: "goal", start: "ready", goal: { effector: hammer, target: mark } },
    { type: "stroke", stroke, effector: hammer, count, start: "ready", end: "recover", events: "contact" },
  ], back: "end" } };
}

test("every stroke of a tool publishes its own contact", () => {
  const blows = strokeAnchors(arm(pivot, 3), instants);
  assert.ok(blows.success);
  // A pivot starts on its mark, so the face is back on it as each cycle ends.
  assert.deepEqual(blows.value, { contact1: 2, contact2: 3, contact3: 4 });
  const turns = strokeAnchors(arm(orbit, 3), instants);
  assert.ok(turns.success);
  assert.deepEqual(turns.value, { contact1: 1.5, contact2: 2.5, contact3: 3.5 });
});

test("a repeat names its first cycle beside the numbered ones", () => {
  const part: IHumanAction.Part = { type: "of", props: {
    stroke: orbit, count: 2, start: "ready", end: "recover", events: "turn", firstEvent: "ready1",
  } };
  const named = strokeAnchors(part, instants);
  assert.ok(named.success);
  assert.deepEqual(named.value, { ready1: 1.75, turn1: 1.75, turn2: 3.25 });
});

test("two arms share the contacts of one tool and refuse two clocks for one name", () => {
  const both = (count: number): IHumanAction.Part => {
    const left = arm(orbit, 3);
    const right = arm(orbit, count);
    assert.ok(left.type === "reachArm" && right.type === "reachArm");
    return { type: "reachBoth", props: { left: { ...left.props, side: "left" }, right: right.props } };
  };
  const shared = strokeAnchors(both(3), instants);
  assert.ok(shared.success);
  assert.deepEqual(shared.value, { contact1: 1.5, contact2: 2.5, contact3: 3.5 });
  // Three cycles meet at 1.5 s and two at 1.75 s.
  const split = strokeAnchors(both(2), instants);
  assert.ok(!split.success);
  assert.match(split.errors[0]!.reason, /0\.250 s/);
});

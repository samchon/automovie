import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import { standGait } from "../test/human-gait/standGait";
import type { IGaitPlan } from "./IGaitPlan";
import type { IGaitTread } from "./IGaitTread";
import { layTreads } from "./layTreads";
import { planStairs } from "./planStairs";
import { prepareGuide } from "./prepareGuide";

type Props = Parameters<typeof planStairs>[0];

const { soleLength } = GAIT_BODY;

function flight(direction: "up" | "down", count: number = 6, tread: number = 0.28): IGaitTread[] {
  return layTreads({ entry: standGait(), body: GAIT_BODY, count, riser: 0.17, tread, start: 0.05, direction });
}
function climb(treads: readonly IGaitTread[], extra: Partial<Props> = {}): ReturnType<typeof planStairs> {
  return planStairs({ entry: standGait(), body: GAIT_BODY, treads, pattern: "stepOverStep", lead: "right", clearance: 0.02, ...extra });
}
function plan(treads: readonly IGaitTread[], extra: Partial<Props> = {}): IGaitPlan {
  const result = climb(treads, extra);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function landings(walk: IGaitPlan): number[] {
  return walk.events.filter((event) => event.name.startsWith("treadContact")).map((event) => event.second);
}

test("the cadence lies in the published ranges for both directions", () => {
  // Riener, Rabuffetti and Frigo 2002: cycle and stance ranges over slopes.
  for (const [direction, low, high] of [["up", 1.4, 1.47], ["down", 1.19, 1.22]] as const) {
    const walk = plan(flight(direction));
    const seconds = landings(walk);
    const cycle: number = seconds[4]! - seconds[2]!;
    assert.ok(low <= cycle && cycle <= high, `${direction} ${cycle}`);
    const stance = walk.contacts.filter((contact) => contact.start > 0 && contact.end < walk.seconds)[1]!;
    const share: number = (stance.end - stance.start) / cycle;
    assert.ok(0.596 <= share && share <= 0.637, `${share}`);
  }
});

test("one foot meets each tread and the last one joins it", () => {
  const treads = flight("up", 4);
  const walk = plan(treads);
  assert.deepEqual(walk.events.map((event) => event.name), [
    "toeOff1", "treadContact1", "toeOff2", "treadContact2", "toeOff3", "treadContact3",
    "toeOff4", "treadContact4", "toeOff5", "treadContact5",
  ]);
  const landed = walk.contacts.filter((contact) => contact.start > 0);
  assert.deepEqual(landed.map((contact) => contact.effector),
    ["rightFoot", "leftFoot", "rightFoot", "leftFoot", "rightFoot"]);
  landed.forEach((contact, k: number) => {
    const { position } = treads[Math.min(k, 3)]!.place;
    assert.ok(nclose(contact.place!.position.z, position.z, 1e-12));
    assert.ok(nclose(contact.place!.position.y, position.y, 1e-12));
  });
  assert.ok(vclose(walk.end.position, { x: 0, y: 4 * 0.17 + 0.95, z: treads[3]!.place.position.z - 0.05 }, 1e-12));
  // Step by step puts both feet on every tread, the same foot first.
  const paired = plan(treads, { pattern: "stepByStep", lead: "left" });
  assert.equal(landings(paired).length, 8);
  assert.ok(paired.contacts.filter((contact) => contact.start > 0).every((contact, k: number) =>
    contact.effector === (k % 2 ? "rightFoot" : "leftFoot")));
});

test("each step has to clear the edges between the treads that its foot leaves and meets", () => {
  for (const [direction, heights] of [["up", [0.17, 0.34, 0.51]], ["down", [0, -0.17, -0.34]]] as const) {
    const treads = flight(direction, 3);
    const landed = plan(treads).contacts.filter((contact) => contact.start > 0);
    assert.deepEqual(landed.map((contact) => contact.over!.map(({ z }) => treads.findIndex(({ place, depth }) =>
      nclose(place.position.z - depth / 2, z, 1e-12)))), [[0], [0, 1], [1, 2], [2]]);
    for (const contact of landed) for (const { y, z } of contact.over!)
      assert.ok(heights.some((height: number, k: number): boolean => nclose(y, height + 0.02, 1e-12) &&
        nclose(z, treads[k]!.place.position.z - treads[k]!.depth / 2, 1e-12)));
  }
});

test("the root climbs with the treads and never back", () => {
  const walk = plan(flight("up"));
  const guide = prepareGuide(walk.guide);
  let last: number = -Infinity;
  for (let k = 0; k <= 200; ++k) {
    const { y } = guide(walk.seconds * k / 200).position;
    assert.ok(y >= last - 1e-3, `at ${k}: ${last - y}`);
    last = y;
  }
  assert.ok(nclose(last, 6 * 0.17 + 0.95, 1e-9));
});

test("a sole longer than its tread hangs its heel ascending and its toes descending", () => {
  const depth: number = 0.24;
  for (const direction of ["up", "down"] as const) {
    const treads = flight(direction, 3, depth);
    const landed = plan(treads).contacts.filter((contact) => contact.start > 0);
    const behind: number = treads[0]!.place.position.z - landed[0]!.place!.position.z;
    // The bearing end meets its edge: the toes ascending, the heel descending.
    assert.ok(nclose(direction === "up" ? soleLength / 2 - behind : soleLength / 2 + behind, depth / 2, 1e-12));
    // On the landing the heel is past the last edge.
    const heel: number = landed.at(-1)!.place!.position.z - soleLength / 2;
    assert.ok(nclose(heel, treads[2]!.place.position.z - depth / 2, 1e-12));
  }
  // Control: a sole that fits stands in the middle.
  const treads = flight("up", 3, 0.3);
  assert.ok(nclose(plan(treads).contacts[2]!.place!.position.z, treads[0]!.place.position.z, 1e-12));
});

test("a declared clock keeps its period, swing and settling", () => {
  const walk = plan(flight("up", 3), { steps: { period: 0.7, swing: 0.6, settle: 0.4, edge: 0 } });
  landings(walk).forEach((second: number, k: number) => assert.ok(nclose(second, 0.7 * (k + 1), 1e-12)));
  assert.ok(nclose(walk.seconds, 4 * 0.7 + 0.4, 1e-12));
  assert.ok(nclose(walk.events[0]!.second, 0.28, 1e-12));
});

test("a duration sets the cadence, and one too short names the missing seconds", () => {
  const treads = flight("up");
  const usual: number = plan(treads).seconds;
  for (const share of [0.7, 1, 2]) {
    const walk = plan(treads, { seconds: usual * share });
    assert.equal(walk.seconds, usual * share);
    assert.ok(walk.seconds - landings(walk).at(-1)! < 1);
  }
  const short = climb(treads, { seconds: 0.3 });
  assert.ok(!short.success);
  const least: number = Number(/at least ([\d.]+) seconds/.exec(short.errors[0]!.expected)![1]);
  assert.ok(climb(treads, { seconds: least + 1e-3 }).success);
  assert.ok(!climb(treads, { seconds: least - 1e-3 }).success);
});

test("a flight on a prop is planned in the prop's frame and names it", () => {
  assert.equal(plan(flight("down"), { on: "escalator" }).on, "escalator");
  assert.equal(plan(flight("down")).on, undefined);
});

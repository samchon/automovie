import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IStanceReference } from "../human-gait/IStanceReference";
import { prepareGuide } from "../human-gait/prepareGuide";
import { prepareStanceReference } from "../human-gait/prepareStanceReference";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPlan } from "../human-travel/ITravelPlan";
import { trackTravel } from "../human-travel/trackTravel";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { readSolePoints } from "../test/human-gait/readSolePoints";
import { WALKER } from "../test/human-travel/WALKER";
import { standWalker } from "../test/human-travel/standWalker";
import type { IStepClock } from "./IStepClock";
import type { IStepInput } from "./IStepInput";
import { observeStepOver } from "./observeStepOver";
import { planStepOver } from "./planStepOver";
import { prepareStepClock } from "./prepareStepClock";

const entry: Frame = { position: { x: 2, y: 1, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
const edge: Frame = { position: { x: 2, y: 1.1, z: 2.72 }, rotation: Q.identity() };
const top: Frame = { ...edge, position: { ...edge.position, z: 2.6575 } };
const timing = { prepare: 0.25, leadSwing: 0.625, transfer: 0.125, trailSwing: 0.75, settle: 0.25 };
const times = { leadToeOff: "up", leadContact: "across", trailToeOff: "follow", trailContact: "down" };
const input: IStepInput = {
  entry, edge, top,
  measure: { hipHeight: 0.9, heel: 0.1, footLength: 0.24 },
  part: { type: "stepOver", props: { obstacle: "kerb", times, advance: 0.625, timing } },
};
const stance: IStanceMeasure = standWalker(entry);
// Rounding in metre-scale translations and cubic interpolation.
const rounding: number = 1e-9;

function measured(lead: AutoMovieHumanSide): IStepClock {
  const clock = prepareStepClock({ ...input, part: { ...input.part, props: { ...input.part.props, lead } } });
  if (!clock.success) assert.fail(JSON.stringify(clock.errors));
  return clock.value;
}
function instantsOf(clock: IStepClock, start: number = 0): Reader.IAnchor[] {
  return Object.entries(clock.anchors!).map(([name, second]) => ({ name, filmSecond: start + second }));
}
function plan(lead: AutoMovieHumanSide, onto?: string): ITravelPlan {
  const clock: IStepClock = measured(lead);
  const planned = planStepOver({ clock, stance, instants: instantsOf(clock), seconds: 2, onto });
  if (!planned.success) assert.fail(JSON.stringify(planned.errors));
  return planned.value;
}
function rowOf(clock: IStepClock, end: number = 6): Reader.IAction {
  return {
    action: "cross", performer: "a", program: "walk", occurrence: { root: "cross", path: [], iterations: [] },
    role: null, overlay: null, entry: 4, interval: { start: 4, end },
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
    instants: instantsOf(clock, 4), events: [], decisive: 5.75,
  };
}

test("the crossing retains custom anchors and refuses absent timing only when measured", () => {
  const clock = prepareStepClock(input);
  assert.ok(clock.success && clock.value.anchors);
  assert.equal(clock.value.lead, "right");
  assert.ok(nclose(clock.value.seconds!, 2, rounding));
  assert.ok(nclose(clock.value.anchors.follow!, 1, rounding));
  assert.ok(nclose(clock.value.anchors.down!, 1.75, rounding));
  assert.ok(vclose(clock.value.exit.position, { x: 2, y: 1, z: 2.375 }, rounding));
  const bound: IStepInput = { ...input, part: { type: "stepOver", props: { ...input.part.props, timing: undefined } } };
  assert.ok(prepareStepClock({ ...bound, needsTiming: false }).success);
  const missing = prepareStepClock(bound);
  assert.ok(!missing.success && missing.errors[0]!.kind === "service");
  const distant = prepareStepClock({ ...input,
    edge: { ...edge, position: { ...edge.position, z: 1.325 } },
    top: { ...top, position: { ...top.position, z: 1.2625 } } });
  assert.ok(!distant.success && distant.errors[0]!.kind === "reach");
  const lost = prepareStepClock({ ...input, part: { type: "stepOver", props: { ...input.part.props,
    timing: { ...timing, transfer: Number.MIN_VALUE } } } });
  assert.ok(!lost.success && lost.errors[0]!.kind === "timing");
});

test("a landing surface sets the height of the landing and has to be level", () => {
  const part: IStepInput["part"] = { ...input.part, props: { ...input.part.props, onto: { prop: "bath", point: "floor" } } };
  const floor: Frame = { position: { x: 2, y: 1.04, z: 2.3 }, rotation: Q.identity() };
  const clock = prepareStepClock({ ...input, part, onto: floor });
  assert.ok(clock.success);
  assert.ok(vclose(clock.value.exit.position, { x: 2, y: 1.04, z: 2.375 }, rounding));
  const planned = planStepOver({ clock: clock.value, stance, instants: instantsOf(clock.value), seconds: 2, onto: "bath" });
  assert.ok(planned.success);
  for (const { point } of planned.value.footfalls) assert.ok(nclose(point.y, 1.04, rounding));
  assert.deepEqual(planned.value.plans[0]!.plan.contacts.map((contact) => contact.on), [undefined, undefined, "bath", "bath"]);
  for (const onto of [undefined, { ...floor, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20) }]) {
    const refused = prepareStepClock({ ...input, part, onto });
    assert.ok(!refused.success && refused.errors[0]!.kind === "reference");
  }
});

for (const lead of ["left", "right"] as const)
  test(`the ${lead} lead and the trailing sole clear the kerb and land past it`, () => {
    const travel: ITravelPlan = plan(lead);
    const { feet } = stance;
    const reference: IStanceReference = prepareStanceReference({ performer: "a", entry: stance.entry, feet,
      plans: [{ start: 0, action: "cross", lift: 0, plan: travel.plans[0]!.plan, guide: prepareGuide(travel.plans[0]!.plan.guide) }] });
    assert.deepEqual(travel.footfalls.map(({ side }) => side), [lead, lead === "left" ? "right" : "left"]);
    for (const { leave, time, side } of travel.footfalls) {
      let over: number = 0;
      for (let sample: number = 1; sample < 400; ++sample) {
        const points = readSolePoints(reference, feet[side], side, leave + (time - leave) * sample / 400);
        for (const { y, z } of Object.values(points)) {
          if (3 - z < 0.28 || 3 - z > 0.405) continue;
          ++over;
          assert.ok(y >= 1.2 - rounding, `${y} at ${z}`);
        }
      }
      assert.ok(over > 0);
      const { position } = stance.entry.feet[side];
      assert.ok(vclose(reference.foot(side, 2).ankle.position,
        { x: position.x, y: 1.1, z: position.z - 0.625 }, rounding));
    }
    assert.ok(vclose(reference.root(2).position, { x: 2, y: 1, z: 2.375 }, rounding));
  });

test("a cut preserves the placed stride and never moves the second landing earlier", () => {
  const clock: IStepClock = measured("right");
  const travel: ITravelPlan = plan("right");
  function track(end: number): ISupportTrack {
    const tracked = trackTravel(travel, { row: rowOf(clock, end), rig: WALKER, root: entry, joints: [], end: 6,
      bones: WALKER.resolve!({ skeleton: "walker", root: null, joints: [] }) }, 0);
    if (!tracked.success) assert.fail(JSON.stringify(tracked.errors));
    return tracked.value;
  }
  const whole = track(6), prefix = track(5.375), landed = track(5.75);
  assert.equal(whole.footfalls.length, 2);
  assert.equal(prefix.footfalls.length, 1);
  assert.equal(landed.footfalls.length, 2);
  assert.ok(prefix.contacts.every((contact) => contact.end <= 5.375));
  assert.ok(prefix.knots.every((second) => second <= 5.375));
  assert.ok(landed.contacts.some((contact) => contact.part === "leftFoot" && contact.start === 5.75));
  for (const time of [5.375, 4.5625, 5, 4.875, 5.375]) {
    const a = whole.at(time, true), b = prefix.at(time, true);
    assert.ok(vclose(a.root.position, b.root.position, rounding));
    assert.ok(vclose(a.limbs.leftLeg!.point, b.limbs.leftLeg!.point, rounding));
  }
});

test("a displayed toe violation survives reduction and tied minima keep their first instant", () => {
  const step: IStepClock = measured("left");
  const row: Reader.IAction = rowOf(step);
  const samples: number[] = [];
  const reader = preparePerformanceReader({
    actions: [row], events: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, row.interval, ({ filmSecond }) => {
    samples.push(filmSecond);
    const leading = filmSecond < 5;
    const suffix = leading ? "Left" : "Right";
    const landed = filmSecond === (leading ? 4.875 : 5.75);
    const frames: Reader.IFrame[] = ["heel", "ball", "toe"].map((site): Reader.IFrame => ({
      type: "site", performer: "a", path: [site + suffix],
      world: { ...Transform.identity(), translation: {
        x: 2, y: landed ? 1 : site === "toe" ? 1.05 : 1.25, z: landed ? 2.5 : 2.65,
      } },
    }));
    const actor: Reader.ISubject = {
      id: "a", root: entry, frames, motion: null, placement: null, clinical: null, polygon: null,
      bones: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [],
      surfaces: [], bindings: [], coverage: null,
    };
    return { success: true, value: { filmSecond, performers: [actor], shapes: [], flights: [],
      inHand: [], effects: [], groupContacts: [] } };
  });
  const result = observeStepOver(reader, "a", row, step, { numerator: 4, denominator: 1 });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.equal(samples.length, 8);
  assert.ok(nclose(samples[1]!, 4.25 + 0.625 / 3, rounding));
  assert.ok(nclose(result.value.lead.toe.clearance!.value, -0.05, rounding));
  assert.ok(nclose(result.value.lead.toe.clearance!.filmSecond, 4.25, rounding));
  assert.ok(nclose(result.value.trail.heel.clearance!.filmSecond, 5, rounding));
  assert.ok(nclose(result.value.trail.ball.beyond, 0.095, rounding));
  // A crossing that is cut before the second landing measures nothing.
  assert.ok(!observeStepOver(reader, "a", rowOf(step, 5.5), step, { numerator: 4, denominator: 1 }).success);
  assert.equal(samples.length, 8);
});

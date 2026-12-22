import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { test } from "vitest";

import { GAIT_BODY } from "../test/human-gait/GAIT_BODY";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitStance } from "./IGaitStance";
import { LONGEST_STEP } from "./LONGEST_STEP";
import { placeLevel } from "./placeLevel";
import { planRecovery } from "./planRecovery";
import { prepareGuide } from "./prepareGuide";

const w: number = Math.sqrt(Gravity.STANDARD / GAIT_BODY.centreHeight);
// Soles straight ahead, so every edge of the support is a round number.
const entry: IGaitStance = {
  root: { position: { x: 0, y: 0.95, z: -0.05 }, heading: 0 },
  feet: {
    left: placeLevel({ x: 0.1, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 0 }),
    right: placeLevel({ x: -0.1, y: 0, z: 0 }, 0, { x: 0, y: 0, z: 0 }),
  },
};
// From the rest at -0.05 m to the toes at 0.135 m, and across to the outer edge.
const TOES: number = 0.185;
const SIDE: number = 0.15;

type Props = Parameters<typeof planRecovery>[0];
function recover(x: number, z: number, more: Partial<Props> = {}): ReturnType<typeof planRecovery> {
  return planRecovery({ entry, body: GAIT_BODY, push: { second: 0, velocity: { x, y: 0, z } }, tie: "right", ...more });
}
function answer(x: number, z: number, more: Partial<Props> = {}) {
  const result = recover(x, z, more);
  assert.ok(result.success, result.success ? "" : result.errors[0]!.reason);
  return result.value;
}
function landings(contacts: readonly IGaitContact[]): IGaitContact[] {
  return contacts.filter((contact) => contact.start > 0);
}

test("the soles hold a push until its capture point passes their edge", () => {
  for (const [x, z, edge] of [[0, 1, TOES], [0, -1, 0.085], [1, 0, SIDE], [-1, 0, SIDE]] as const) {
    assert.equal(answer(x * 0.99 * edge * w, z * 0.99 * edge * w).outcome, "absorb");
    assert.equal(answer(x * 1.01 * edge * w, z * 1.01 * edge * w).outcome, "step");
  }
});

test("a held push sways as a critically damped pendulum and comes back", () => {
  const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0.3 };
  const { plan } = answer(0, 0.3, { push: { second: 0.5, velocity } });
  const read = prepareGuide(plan!.guide);
  // The displacement obeys x'' = -2 r x' - r^2 x from the pushed speed.
  const rate = w / Math.sqrt(3), h = 1e-4;
  const lean = (second: number): number => read(0.5 + second).position.z + 0.05;
  assert.ok(nclose(read(0.5).velocity.z, 0.3, 1e-12));
  for (const at of [0.2, 0.7, 1.5]) {
    const [a, b, c] = [lean(at - h), lean(at), lean(at + h)];
    assert.ok(nclose((a - 2 * b + c) / h ** 2, -rate * (c - a) / h - rate ** 2 * b, 1e-6));
    assert.ok(nclose((c - a) / (2 * h), read(0.5 + at).velocity.z, 1e-7));
  }
  assert.ok(nclose(lean(plan!.seconds - 0.5), 0.001, 1e-9));
  assert.ok(vclose(read(0.4).position, entry.root.position, 1e-12));
  assert.ok(nclose(read(0.5 + 1 / rate).position.z, -0.05 + 0.3 / rate / Math.E, 1e-12));
  assert.deepEqual(plan!.events, []);
});

test("a foot lands under the capture point that ran from the toes", () => {
  const { outcome, plan } = answer(0, 1.2 * TOES * w);
  assert.equal(outcome, "step");
  const [caught, ...rest] = landings(plan!.contacts);
  assert.equal(rest.length, 0);
  assert.equal(caught!.effector, "rightFoot");
  assert.ok(nclose(caught!.start, 0.534, 1e-12));
  // The rest over a sole lies 0.05 m behind its middle.
  assert.ok(nclose(caught!.place!.position.z, 0.135 + 0.2 * TOES * Math.exp(w * 0.534) + 0.05, 1e-9));
  assert.deepEqual(plan!.events.map((event) => event.name), ["tipped", "caught", "capture1"]);
  // The guide leaves at the pushed speed and ends at rest between the soles.
  assert.ok(nclose((prepareGuide(plan!.guide)(1e-5).position.z + 0.05) / 1e-5, 1.2 * TOES * w, 1e-3));
  assert.ok(nclose(plan!.end.position.z, caught!.place!.position.z / 2 - 0.05, 1e-9));
});

test("a push to the side is caught by the foot on that side, without a crossing", () => {
  for (const sign of [1, -1]) {
    const [caught, ...rest] = landings(answer(sign * 1.05 * SIDE * w, 0).plan!.contacts);
    assert.equal(caught!.effector, sign > 0 ? "leftFoot" : "rightFoot");
    assert.equal(rest.length, 0);
    assert.ok(sign * caught!.place!.position.x > 0.1);
  }
});

test("steps that one leg cannot make are shared, and too fast a push is a fall", () => {
  const { plan } = answer(0, 1.9 * TOES * w);
  const steps = landings(plan!.contacts);
  assert.equal(steps.length, 2);
  // The first sole's toes hold the point back while the other foot passes, at
  // the longest step and a Froude number of one half.
  const swing = LONGEST_STEP * Math.sqrt(GAIT_BODY.hipHeight / (0.5 * Gravity.STANDARD));
  assert.ok(nclose(steps[1]!.start - steps[0]!.start, swing, 1e-12));
  const toes = steps[0]!.place!.position.z + 0.135;
  const escape = 0.135 + 0.9 * TOES * Math.exp(w * 0.534) - toes;
  assert.ok(nclose(steps[1]!.place!.position.z, toes + escape * Math.exp(w * swing) + 0.05, 1e-9));
  steps.forEach((step, k) => assert.equal(step.effector, k % 2 ? "leftFoot" : "rightFoot"));
  // The first leg gives all it has, and the second only what is left to catch.
  const longest = LONGEST_STEP * GAIT_BODY.hipHeight;
  assert.ok(nclose(V.distance(steps[0]!.place!.position, entry.feet.left.position), longest, 1e-12));
  assert.ok(V.distance(steps[1]!.place!.position, steps[0]!.place!.position) < longest);
  assert.deepEqual(answer(0, 3 * TOES * w), { outcome: "fall", plan: null });
});

test("an outcome that the push denies is refused by the distance that denies it", () => {
  const absorbed = recover(0, 1.2 * TOES * w, { outcome: "absorb" });
  assert.ok(!absorbed.success);
  assert.match(absorbed.errors[0]!.reason, /0\.03(7|69)/);
  assert.ok(!recover(0, 0.9 * TOES * w, { outcome: "fall" }).success);
  assert.ok(!recover(0, 3 * TOES * w, { outcome: "step" }).success);
  // Controls: each outcome at a push that allows it.
  assert.equal(answer(0, 0.9 * TOES * w, { outcome: "absorb" }).outcome, "absorb");
  assert.equal(answer(0, 1.2 * TOES * w, { outcome: "fall" }).plan, null);
  assert.equal(answer(0, 0.9 * TOES * w, { outcome: "step" }).outcome, "step");
});

test("a duration that ends before the landing names the missing seconds", () => {
  const push = { second: 0.5, velocity: { x: 0, y: 0, z: 1.2 * TOES * w } };
  const early = recover(0, 0, { push, seconds: 1 });
  assert.ok(!early.success);
  assert.match(early.errors[0]!.reason, /0\.03(4|39)/);
  const { plan } = answer(0, 0, { push, seconds: 3 });
  assert.equal(plan!.seconds, 3);
  assert.ok(nclose(plan!.events[1]!.second, 1.034, 1e-12));
  assert.deepEqual(plan!.contacts.filter((contact) => contact.start === 0).map((contact) => contact.end).sort((a, b) => a - b), [0.889, 3]);
  assert.ok(vclose(prepareGuide(plan!.guide)(3).position, plan!.end.position, 1e-9));
});

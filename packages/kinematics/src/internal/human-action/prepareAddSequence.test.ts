import { nclose } from "@automovie/config";
import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";
import { prepareAddSequence } from "./prepareAddSequence";

const origin: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const rig: IRig = {
  human: true,
  parents: new Map([["hips", null], ["spine", "hips"], ["head", "spine"]]),
  sites: new Map(),
  skeleton: {
    id: "test",
    bones: [
      { bone: "hips", parent: null, rest: Transform.identity(), constraint: null },
      { bone: "spine", parent: "hips", rest: Transform.identity(), constraint: null },
      { bone: "head", parent: "spine", rest: Transform.identity(), constraint: null },
    ],
  },
};

/** The head's curve over a window of `end` seconds. */
function head(
  props: Extract<IHumanAction.Part, { type: "add" }>["props"], end: number,
): { at(second: number): readonly [number, number]; rate: number } {
  const made = prepareAddSequence([{ type: "add", props }], new Map([["a", 0], ["b", end]]), origin, [], rig);
  assert.ok(made && made.success);
  const { value } = made;
  return {
    at(second) {
      const joint = value.read(second, false).joints.find((row) => row.bone === "head");
      assert.ok(joint);
      return [joint.flexion ?? 0, joint.twist ?? 0];
    },
    rate: value.rates.get("head")!,
  };
}

/**
 * A repeated addition swings evenly through its window.
 *
 * Scenarios:
 *
 * 1. Three nods in 1.2 s reach their angle at 0.2, 0.6 and 1.0 s, and the head is
 *    back where it started at 0, 0.4, 0.8 and 1.2 s.
 * 2. Two shakes in 1.6 s turn to one side at 0.2 and 1.0 s and to the other at
 *    0.6 and 1.4 s, and cross the start halfway between.
 * 3. More nods at the same tempo have the same joint rate.
 * 4. A ramp beside a repetition is refused by its name.
 * 5. A shake that leaves the joint's range only on its opposite side is refused.
 * 6. A shake that keeps half of its size turns 16 and then 8 degrees to either side.
 */
test("a repeated addition swings evenly and returns to where it started", () => {
  const nod = head({ start: "a", end: "b", angles: { head: [10, 0, 0] }, repeat: { count: 3 } }, 1.2);
  for (const second of [0.2, 0.6, 1]) assert.ok(nclose(nod.at(second)[0], 10, 1e-9));
  for (const second of [0, 0.4, 0.8, 1.2]) assert.ok(nclose(nod.at(second)[0], 0, 1e-9));

  const shake = head({
    start: "a", end: "b", angles: { head: [0, 0, 16] }, repeat: { count: 2, opposite: true },
  }, 1.6);
  for (const second of [0.2, 1]) assert.ok(nclose(shake.at(second)[1], 16, 1e-9));
  for (const second of [0.6, 1.4]) assert.ok(nclose(shake.at(second)[1], -16, 1e-9));
  for (const second of [0, 0.4, 0.8, 1.2, 1.6]) assert.ok(nclose(shake.at(second)[1], 0, 1e-9));

  const longer = head({ start: "a", end: "b", angles: { head: [10, 0, 0] }, repeat: { count: 6 } }, 2.4);
  assert.ok(nclose(longer.rate, nod.rate, 1e-9));

  const times = new Map([["a", 0], ["b", 1]]);
  const ramped = prepareAddSequence([{ type: "add", props: {
    start: "a", end: "b", rise: 0.1, angles: { head: [10, 0, 0] }, repeat: { count: 2 },
  } }], times, origin, [], rig);
  assert.ok(ramped && !ramped.success);
  assert.equal(ramped.errors[0]!.kind, "parameter");

  const entered = [{ bone: "head" as const, flexion: 0, abduction: 0, twist: 40 }];
  const inward = prepareAddSequence([{ type: "add", props: {
    start: "a", end: "b", angles: { head: [0, 0, -20] }, repeat: { count: 1 },
  } }], times, origin, entered, rig);
  assert.ok(inward && inward.success);
  const outward = prepareAddSequence([{ type: "add", props: {
    start: "a", end: "b", angles: { head: [0, 0, -20] }, repeat: { count: 1, opposite: true },
  } }], times, origin, entered, rig);
  assert.ok(outward && !outward.success);
  assert.equal(outward.errors[0]!.kind, "range");

  const damped = head({
    start: "a", end: "b", angles: { head: [0, 0, 16] }, repeat: { count: 2, opposite: true, keep: 0.5 },
  }, 1.6);
  for (const [second, twist] of [[0.2, 16], [0.6, -16], [1, 8], [1.4, -8], [1.6, 0]] as const)
    assert.ok(nclose(damped.at(second)[1], twist, 1e-9));
});

test("prepareAddSequence merges overlapping additive pulses and checks combined clinical ROM", () => {
  const times = new Map([["a", 0], ["b", 1], ["c", 2], ["d", 3]]);
  const parts: IHumanAction.Part[] = [
    { type: "add", props: { start: "a", end: "c", rise: 0.2, fall: 0.2, angles: { head: [10, 0, 0] } } },
    { type: "add", props: { start: "b", end: "d", rise: 0.2, fall: 0.2, angles: { head: [15, 0, 0] } } },
  ];
  const merged = prepareAddSequence(parts, times, origin, [], rig);
  assert.ok(merged && merged.success);
  assert.equal(merged.value.start, 0);
  assert.equal(merged.value.end, 3);
  const peak = merged.value.read(1.5, false).joints.find((j) => j.bone === "head");
  assert.ok(peak && nclose(peak.flexion ?? 0, 25, 1e-9));

  // Non-overlapping pulses yield undefined so the caller handles them independently.
  const disjoint: IHumanAction.Part[] = [
    { type: "add", props: { start: "a", end: "b", rise: 0.2, fall: 0.2, angles: { head: [10, 0, 0] } } },
    { type: "add", props: { start: "c", end: "d", rise: 0.2, fall: 0.2, angles: { head: [10, 0, 0] } } },
  ];
  assert.equal(prepareAddSequence(disjoint, times, origin, [], rig), undefined);

  // Combined pulses exceeding head flexion ROM are refused honestly.
  const excessive: IHumanAction.Part[] = [
    { type: "add", props: { start: "a", end: "c", rise: 0.2, fall: 0.2, angles: { head: [40, 0, 0] } } },
    { type: "add", props: { start: "b", end: "d", rise: 0.2, fall: 0.2, angles: { head: [40, 0, 0] } } },
  ];
  const refused = prepareAddSequence(excessive, times, origin, [], rig);
  assert.ok(refused && !refused.success);
  assert.equal(refused.errors[0]!.kind, "range");
});

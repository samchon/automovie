import { observeWork } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

const still = { x: 0, y: 0, z: 0 };

const pad = (relation: number, x: number): AutoMovieKinematicsMassMovement.IContact => ({
  at: {
    relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
    corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: x + a! * 0.1, y: 0, z: b! * 0.1 })),
  },
  moves: null,
});

/** Stand on both pads, on the right one alone and on both again. */
const shift = (body: number): AutoMovieKinematicsMassMovement.IGroup => {
  const calm = { centre: { x: 0, y: 1, z: 0 }, velocity: still };
  const [left, right] = [pad(2 * body, -0.12), pad(2 * body + 1, 0.12)];
  return {
    bodies: Int32Array.of(body), start: calm, end: calm, wishes: [],
    phases: [[left, right], [right], [left, right]].map((contacts, number) => ({
      phase: number, interval: { start: number, end: number + 1 }, mass: 70, contacts, applied: [], inner: null,
    })),
  };
};

/** Move the groups with and without an observer and give what was charged. */
function charge(groups: readonly AutoMovieKinematicsMassMovement.IGroup[]): Readonly<Record<string, number>> {
  const { plain, observed, after, charged, live, stops } = observeWork((work) => AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, groups, holds: [], tolerance: 1e-3,
  }, work));
  acceptStaged(plain);
  assert.deepEqual(observed, plain);
  assert.deepEqual(after, plain);
  assert.equal(live, 0);
  assert.deepEqual(stops.map(([stopped, held]) => [stopped, held]), stops.map(() => [true, 0]));
  return charged;
}

test("a shift of weight charges each group once and keeps its answer under an observer", () => {
  const [one, two] = [charge([shift(0)]), charge([shift(0), shift(1)])];
  // Groups without a common contact are moved by themselves, so equal ones cost the same.
  assert.ok(one["operations"]! > 0);
  assert.ok(two["operations"]! > one["operations"]! && two["operations"]! <= 2 * one["operations"]! + 16,
    JSON.stringify([one, two]));
});

test("a flight charges less than a shift of the same length over supports", () => {
  const flight = charge([{
    bodies: Int32Array.of(0), end: null, wishes: [], start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 1, y: 3, z: 0 } },
    phases: [0, 1, 2].map((number) => ({
      phase: number, interval: { start: number, end: number + 1 }, mass: 70, contacts: [], applied: [], inner: null,
    })),
  }]);
  assert.ok((flight["operations"] ?? 0) < charge([shift(0)])["operations"]!);
});

import type { IAutoMovieResolvedMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";

const [HEIGHT, END] = [0.5, 2];

test.each([
  { name: "a point", half: 0 },
  { name: "a short edge", half: 0.03 },
])("a wish beside $name moves the mass no other way when its phase is cut before", ({ half }): void => {
  const [whole, cut] = [move(half, []), move(half, [0.5])];
  const seconds: readonly number[] = Array.from({ length: 41 }, (_, index) => (END * index) / 40);
  const missed: readonly (readonly [number, number, number])[] = seconds.map((second) => [second, at(whole, second), at(cut, second)]);
  assert.ok(missed.every(([, a, b]) => Math.abs(a - b) <= 1e-3), JSON.stringify(missed.map((ones) => ones.map((one) => Number(one.toFixed(4))))));
});

/** A mass at rest over a contact, wanted 0.1 m beside it at half of its time. */
function move(half: number, cuts: readonly number[]): readonly IAutoMovieResolvedMass[] {
  const ends: readonly number[] = [...cuts, END];
  return AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      bodies: Int32Array.of(0), end: null, start: { centre: { x: 0, y: HEIGHT, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      wishes: [{ statement: 0, second: 1, rank: 100, weight: 1, along: [{ direction: { x: 0, y: 0, z: 1 }, place: 0.1 }] }],
      phases: ends.map((end, phase) => ({
        mass: 20, applied: [], inner: null, phase, interval: { start: ends[phase - 1] ?? 0, end },
        contacts: [{
          at: {
            relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, most: null, share: null, force: null, habit: null, pull: null,
            corners: half ? [-1, 1].map((z) => ({ x: 0, y: 0, z: z * half })) : [{ x: 0, y: 0, z: 0 }],
          },
          moves: null,
        }],
      })),
    }],
  }).value.groups[0]!.masses;
}

const at = (masses: readonly IAutoMovieResolvedMass[], second: number): number =>
  evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second)[2]!;

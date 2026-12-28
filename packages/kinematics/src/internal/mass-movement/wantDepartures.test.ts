import type { IAutoMovieResolvedMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { near } from "../test/trial/near";

const TOLERANCE = 1e-3;
const [HEIGHT, HALF, APART] = [0.52, 0.2, 0.3];
const [OFF, MEETS, PARTS, ON, END] = [0.65, 0.85, 0.9, 1.05, 1.55];

test.each([
  { name: "x", masses: [40, 40] }, { name: "x", masses: [40, 120] }, { name: "z", masses: [120, 40] },
] as const)("two masses of $masses kg that stand apart along $name hold together in the air without a push", ({ name, masses }): void => {
  // 0.1 m is left between what touches, and the common centre stays.
  const gap: number = 0.1;
  const [one, two] = masses;
  const ways: readonly number[] = [gap * two / (one + two), -gap * one / (one + two)];
  const { groups } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    groups: masses.map((mass, body) => jump(body, mass, name, body * APART, [
      [MEETS, body * APART + ways[body]!], [PARTS, body * APART + ways[body]!],
    ])),
  }).value;
  const apart = (second: number): number => at(groups[1]!.masses, name, second) - at(groups[0]!.masses, name, second);
  for (const second of [OFF, MEETS, 0.875, PARTS, ON])
    near(apart(second), APART - gap, TOLERANCE, `apart at ${second} s`);
  for (const { missed } of groups) assert.ok(missed.every((one) => one <= TOLERANCE), String(missed));
});

test("a flight that goes with something leaves where its straight way begins", (): void => {
  const { masses, missed } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    // At 0.1 m/s the feet that land at 0.12 m can still stop the mass within their 0.2 m.
    groups: [jump(0, 40, "x", 0, [[MEETS, 0.1], [PARTS, 0.105]])],
  }).value.groups[0]!;
  assert.ok(missed.every((one) => one <= TOLERANCE), String(missed));
  near(at(masses, "x", OFF), 0.08, TOLERANCE, "departure");
});

test("a place alone is met, and two beyond the feet are neared as far as these bear", (): void => {
  const leaves = (places: readonly (readonly [number, number])[]) => {
    const { masses, missed } = AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
      groups: [jump(0, 40, "x", 0, places)],
    }).value.groups[0]!;
    return { from: at(masses, "x", OFF), missed: Math.max(...missed.slice(0, places.length)) };
  };
  const alone: number = leaves([[MEETS, 0.1]]).missed;
  assert.ok(alone <= TOLERANCE, String(alone));
  const beyond = leaves([[MEETS, 0.5], [PARTS, 0.5]]);
  assert.ok(beyond.from > HALF / 2 && beyond.from <= HALF + TOLERANCE, String(beyond.from));
  assert.ok(beyond.missed > TOLERANCE, "what the feet do not bear stays missed");
});

test("a crouched jump meets both ends of a lasting flight contact within tolerance", (): void => {
  // Exact Social chestBump geometry: crouch at 0.4 s (x = 0, y = 0.4), takeoff at 0.65 s,
  // lasting airborne contact at 0.85..0.90 s at x = 0.05 m (APART = 0.30, gap = 0.10, equal masses),
  // landing at 1.05 s, end at 1.55 s, support half-width 0.13 m (walker hips ±0.10 + sole 0.03).
  const footHalf = 0.13;
  const contacts: readonly AutoMovieKinematicsMassMovement.IContact[] = [{
    at: {
      relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
      corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({
        x: x! * footHalf, y: 0, z: z! * footHalf,
      })),
    },
    moves: null,
  }];
  const { masses, missed } = AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -9.81, z: 0 }, holds: [], tolerance: TOLERANCE,
    groups: [{
      bodies: Int32Array.of(0),
      end: null,
      start: { centre: { x: 0, y: HEIGHT, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      wishes: [
        // Crouch low at 0.4 s: x = 0, y = 0.4
        { statement: 0, second: 0.4, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0 }, { direction: { x: 0, y: 1, z: 0 }, place: 0.4 }] },
        { statement: -1, second: OFF, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
        // Lasting flight contact at 0.85 and 0.90 s at x = 0.05
        { statement: 1, second: MEETS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.05 }] },
        { statement: 2, second: PARTS, rank: 1, weight: 1, along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.05 }] },
        { statement: -1, second: ON, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }] },
      ],
      phases: [[0, OFF], [OFF, ON], [ON, END]].map(([start, end], phase) => ({
        mass: 20, applied: [], inner: null, phase, interval: { start: start!, end: end! }, contacts: phase === 1 ? [] : contacts,
      })),
    }],
  }).value.groups[0]!;
  near(at(masses, "x", OFF), 0.05, TOLERANCE, "takeoff x");
  near(at(masses, "x", MEETS), 0.05, TOLERANCE, "meets x");
  near(at(masses, "x", PARTS), 0.05, TOLERANCE, "parts x");
  assert.ok(missed[2]! <= TOLERANCE && missed[3]! <= TOLERANCE, `flight misses: ${Array.from(missed)}`);
});

/** Stand, fly and stand again, with places that are wanted in the air. */
function jump(
  body: number,
  mass: number,
  name: "x" | "z",
  place: number,
  places: readonly (readonly [second: number, place: number])[],
): AutoMovieKinematicsMassMovement.IGroup {
  const unit = { x: 0, y: 0, z: 0, [name]: 1 };
  const contacts: readonly AutoMovieKinematicsMassMovement.IContact[] = [{
    at: {
      relation: body, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
      corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({
        x: x! * HALF + unit.x * place, y: 0, z: z! * HALF + unit.z * place,
      })),
    },
    moves: null,
  }];
  const up = (second: number): AutoMovieKinematicsMassMovement.IWish => ({
    statement: -1, second, rank: null, weight: 1, along: [{ direction: { x: 0, y: 1, z: 0 }, place: HEIGHT }],
  });
  return {
    bodies: Int32Array.of(body), end: null,
    start: { centre: { ...unit, [name]: place, y: HEIGHT }, velocity: { x: 0, y: 0, z: 0 } },
    wishes: [
      ...places.map(([second, wanted], statement) => ({
        statement, second, rank: 1, weight: 1, along: [{ direction: unit, place: wanted }],
      })),
      up(OFF), up(ON),
    ],
    phases: [[0, OFF], [OFF, ON], [ON, END]].map(([start, end], phase) => ({
      mass, applied: [], inner: null, phase, interval: { start: start!, end: end! }, contacts: phase === 1 ? [] : contacts,
    })),
  };
}

const at = (masses: readonly IAutoMovieResolvedMass[], name: "x" | "z", second: number): number =>
  evaluateStagedCurve(masses.find(({ interval }) => second <= interval.end)!.centre, second)[name === "x" ? 0 : 2]!;

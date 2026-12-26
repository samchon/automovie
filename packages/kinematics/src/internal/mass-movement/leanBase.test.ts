import type { IAutoMovieResolvedMass, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { near } from "../test/trial/near";

const FALL = 9.81;

/** Metres from the ankle to the heel and to the toes, for a mass that stands 1 m high. */
const [HEEL, TOES] = [-0.125, 0.2];

describe("A mass whose bodies already give it a way", (): void => {
  test.each([0, -0.4])("begins to lean before its sole would lose it, while it goes %s m down", (down): void => {
    for (const size of [0.5, 1, 2]) {
      const time = Math.sqrt(size);
      const masses = move(size, -0.38, down);
      near(readAt(masses, 0).centre[2]!, 0, 1e-9, "begin");
      near(readAt(masses, 1e-3 * time).centre[2]! / size, 0, 1e-5, "it begins at rest");
      for (let index = 0; index <= 256; ++index) {
        const second = (2 * time * index) / 256;
        const { centre: [, y, z], force: [, upward, ahead], moment: [turn] } = readAt(masses, second);
        const load = (z! - (y! * ahead!) / upward! + turn! / upward!) / size;
        // The cubics between two knots of a lean give its load to a two-hundredth.
        assert.ok(HEEL - 2e-3 <= load && load <= TOES + 2e-3, `load at ${load} m of a size of ${size} at ${second / time}`);
      }
      const { centre: [, low, back] } = readAt(masses, time);
      near(low! / size, 1 + down, 1e-6, "the height is that of the way");
      assert.ok(back! / size > -0.2 && back! / size < 0, `${back! / size} m aside`);
    }
  });

  test("leans aside from both soles to the one that stays, and then to the next one", (): void => {
    const [aside, step, pace] = [0.1, 0.6, 1];
    // It goes straight ahead, from rest to an even pace within 0.6 s.
    const base: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 0.6, 1.6),
      coefficients: Float64Array.of(
        0, 0, 0, 0, 1, 0, 0, 0, 0, 0, pace / 1.2, 0,
        0, 0, 0, 0, 1, 0, 0, 0, 0.3 * pace, pace, 0, 0,
      ),
    };
    const [left, right, next] = [soleAt(0, aside, 0), soleAt(1, -aside, 0), soleAt(2, aside, step)];
    const phases = [
      { interval: { start: 0, end: 0.35 }, contacts: [left, right] },
      { interval: { start: 0.35, end: 0.9 }, contacts: [right] },
      { interval: { start: 0.9, end: 1 }, contacts: [right, next] },
      { interval: { start: 1, end: 1.6 }, contacts: [next] },
    ].map((one, phase) => ({ ...one, mass: 70, applied: [], inner: null, phase }));
    const { masses } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
      groups: [{
        bodies: Int32Array.of(0), end: null, wishes: [], base,
        start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } }, phases,
      }],
    })).groups[0]!;
    near(readAt(masses, 1e-3).centre[0]!, 0, 1e-5, "it begins at rest");
    const missed = Array.from({ length: 321 }, (_, index) => {
      const second = index / 200;
      const { contacts } = phases.find(({ interval }) => second <= interval.end)!;
      const { centre: [x, y, z], force: [push, upward, ahead] } = readAt(masses, second);
      const load = { x: x! - (y! * push!) / upward!, z: z! - (y! * ahead!) / upward! };
      const corners = contacts.flatMap(({ at }) => at.corners);
      const beyond = (["x", "z"] as const).map((axis) => Math.max(
        Math.min(...corners.map((corner) => corner[axis])) - load[axis],
        load[axis] - Math.max(...corners.map((corner) => corner[axis])),
      ));
      return { second, beyond: Math.max(...beyond) };
    }).filter(({ beyond }) => beyond > 2e-3);
    assert.deepEqual(missed, []);
  });

  test("goes exactly on it where the sole bears it", (): void => {
    const masses = move(1, -0.05, 0);
    for (const second of [0.25, 0.5, 1, 1.75, 2])
      near(readAt(masses, second).centre[2]!, evaluateStagedCurve(wayOf(1, -0.05, 0), second)[2]!, 1e-9, `at ${second} s`);
  });
});

/** A sole on the ground whose ankle is over a place. */
function soleAt(relation: number, x: number, z: number): AutoMovieKinematicsMassMovement.IContact {
  return {
    at: {
      relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, most: null, share: null, force: null, habit: null, pull: null,
      corners: [HEEL, TOES].flatMap((ahead) => [-0.05, 0.05].map((aside) => ({ x: x + aside, y: 0, z: z + ahead }))),
    },
    moves: null,
  };
}

/** Back and down and up again, from rest to rest. A second for a size of a metre goes with the root of the size. */
function wayOf(size: number, back: number, down: number): IAutoMovieStagedCurve {
  const time = Math.sqrt(size);
  const go = (way: number): readonly number[] => [(3 * way * size) / (time * time), (-2 * way * size) / (time * time * time)];
  return {
    kind: "place", width: 3, times: Float64Array.of(0, time, 2 * time),
    coefficients: Float64Array.of(
      0, 0, 0, 0, size, 0, ...go(down), 0, 0, ...go(back),
      0, 0, 0, 0, (1 + down) * size, 0, ...go(-down), back * size, 0, ...go(-back),
    ),
  };
}

function move(size: number, back: number, down: number): readonly IAutoMovieResolvedMass[] {
  return acceptStaged(AutoMovieKinematicsMassMovement.move({
    gravity: { x: 0, y: -FALL, z: 0 }, holds: [], tolerance: 1e-3,
    groups: [{
      bodies: Int32Array.of(0), end: null, wishes: [], base: wayOf(size, back, down),
      start: { centre: { x: 0, y: size, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
      phases: [{
        mass: 70, applied: [], inner: null, phase: 0, interval: { start: 0, end: 2 * Math.sqrt(size) },
        contacts: [{
          at: {
            relation: 0, normal: { x: 0, y: 1, z: 0 }, friction: 0.8, most: null, share: null, force: null, habit: null, pull: null,
            corners: [HEEL, TOES].flatMap((z) => [-0.15, 0.15].map((x) => ({ x: x * size, y: 0, z: z * size }))),
          },
          moves: null,
        }],
      }],
    }],
  })).groups[0]!.masses;
}

function readAt(masses: readonly IAutoMovieResolvedMass[], second: number) {
  const { centre, load } = masses.find(({ interval }) => second <= interval.end)!;
  return {
    centre: evaluateStagedCurve(centre, second),
    force: evaluateStagedCurve(load!.force, second),
    moment: evaluateStagedCurve(load!.moment, second),
  };
}

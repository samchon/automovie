import type { IAutoMovieResolvedMass, IAutoMovieStagedCurve, IAutoMovieStagingResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

const gravity = { x: 0, y: -9.81, z: 0 };
const still = { x: 0, y: 0, z: 0 };
const region = (relation: number, x: number, half: number): AutoMovieKinematicsMassMovement.IContact => ({
  at: {
    relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
    corners: [{ x: x - half, y: 0, z: -half }, { x: x + half, y: 0, z: -half }, { x: x + half, y: 0, z: half }, { x: x - half, y: 0, z: half }],
  },
  moves: null,
});
const phase = (number: number, start: number, end: number, mass: number, contacts: readonly AutoMovieKinematicsMassMovement.IContact[]): AutoMovieKinematicsMassMovement.IPhase =>
  ({ phase: number, interval: { start, end }, mass, contacts, applied: [], inner: null });
const at = (mass: IAutoMovieResolvedMass, axis: number, seconds: number): number => {
  const [k0 = 0, k1 = 0, k2 = 0, k3 = 0, k4 = 0, k5 = 0] = mass.centre.subarray(6 * axis, 6 * axis + 6);
  return k0 + k1 * seconds + k2 * seconds ** 2 + k3 * seconds ** 3 + k4 * Math.exp(mass.rate * seconds) + k5 * Math.exp(-mass.rate * seconds);
};

const move = (...groups: readonly AutoMovieKinematicsMassMovement.IGroup[]): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer> =>
  AutoMovieKinematicsMassMovement.move({ gravity, groups, holds: [], tolerance: 1e-3 });
const alone = (group: AutoMovieKinematicsMassMovement.IGroup): AutoMovieKinematicsMassMovement.IMovement => {
  const [only] = acceptStaged(move(group)).groups;
  assert.ok(only);
  return only;
};

describe("Movement of a common mass", (): void => {
  test("a flight follows weight alone, at any mass", (): void => {
    for (const mass of [0.2, 72, 20000]) {
      const { masses } = alone({
        bodies: Int32Array.of(0), phases: [phase(0, 1, 1.6, mass, [])], end: null, wishes: [],
        start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 2, y: 3, z: 0 }, turning: still, acceleration: null },
      });
      const [flight] = masses;
      assert.ok(flight);
      for (const u of [0.1, 0.35, 0.6]) {
        assert.ok(Math.abs(at(flight, 0, u) - 2 * u) < 1e-9);
        assert.ok(Math.abs(at(flight, 1, u) - (1 + 3 * u - 4.905 * u * u)) < 1e-9);
      }
    }
  });

  test("a mass that rests over one region keeps its reserve", (): void => {
    const rest = { centre: { x: 0.05, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null };
    const { masses, reserves } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 2, 480, [region(3, 0, 0.2)])], start: rest, end: rest, wishes: [],
    });
    assert.ok(Math.abs((reserves[0] ?? 0) - 0.15) < 1e-6);
    const [load] = masses[0]?.loads ?? [];
    assert.equal(load?.relation, 3);
    assert.ok(Math.abs((load?.force[6] ?? 0) - 480 * 9.81) < 1e-6);
  });

  test("weight passes from one region to the other without a jump", (): void => {
    const [left, right] = [region(0, -0.3, 0.05), region(1, 0.3, 0.05)];
    const { masses, reserves } = alone({
      bodies: Int32Array.of(0), wishes: [],
      phases: [phase(0, 0, 1, 72, [left]), phase(1, 1, 1.4, 72, [left, right]), phase(2, 1.4, 2.4, 72, [right])],
      start: { centre: { x: -0.3, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null },
      end: { centre: { x: 0.3, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null },
    });
    reserves.forEach((reserve) => assert.ok(reserve >= -1e-3));
    const [first, second, third] = masses;
    assert.ok(first && second && third);
    assert.ok(Math.abs(at(first, 0, 1) - at(second, 0, 0)) < 1e-9);
    assert.ok(Math.abs(at(second, 0, 0.4) - at(third, 0, 0)) < 1e-9);
  });

  test("a wish that would tip the bodies over is missed and stated", (): void => {
    const { missed, reserves } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 4, 72, [region(0, 0, 0.1)])], end: null,
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null },
      wishes: [{ second: 4, centre: [0.5, null, null], statement: 7, rank: 1000, weight: 1 }],
    });
    assert.ok((missed[0] ?? 0) > 0.1);
    assert.ok((reserves[0] ?? -1) >= -1e-3);
  });

  test("a flight that cannot arrive is refused with what is missing", (): void => {
    const [error] = refuseStaged(move({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 72, [])], wishes: [],
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 }, turning: still, acceleration: null },
      end: { centre: { x: 1, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 }, turning: still, acceleration: null },
    }));
    assert.equal(error?.kind, "missed");
  });

  test("two that lean back on one hold pull with equal and opposite forces", (): void => {
    const lean = (side: number, relation: number): AutoMovieKinematicsMassMovement.IGroup => {
      const rest = { centre: { x: 0.7 * side, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null };
      return { bodies: Int32Array.of(relation), phases: [phase(0, 0, 2, 72, [region(relation, 0.5 * side, 0.05)])], start: rest, end: rest, wishes: [] };
    };
    const at: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0) };
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, groups: [lean(-1, 0), lean(1, 1)],
      holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: 2 }, at, turns: false, most: null }],
    }));
    const [left, right] = groups.map((group) => group.masses[0]?.loads.find((load) => load.relation === 9)?.force[0] ?? Number.NaN);
    // The outer edge of each contact is 0.15 metres inside the mass, and the hold is 1 metre above it.
    const least: number = 72 * 9.81 * 0.15;
    assert.ok(left !== undefined && right !== undefined && Math.abs(left + right) < 1e-6);
    assert.ok(left > least - 1 && left < least + 1);
  });
});

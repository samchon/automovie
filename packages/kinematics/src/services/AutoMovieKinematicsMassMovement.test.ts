import type { IAutoMovieResolvedMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

const gravity = { x: 0, y: -9.81, z: 0 };
const still = { x: 0, y: 0, z: 0 };
const region = (relation: number, x: number, half: number): AutoMovieKinematicsMassMovement.IContact => ({
  at: {
    relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null,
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

describe("Movement of a common mass", (): void => {
  test("a flight follows weight alone, at any mass", (): void => {
    for (const mass of [0.2, 72, 20000]) {
      const { masses } = acceptStaged(AutoMovieKinematicsMassMovement.move({
        bodies: Int32Array.of(0), gravity, phases: [phase(0, 1, 1.6, mass, [])], end: null, wishes: [], tolerance: 1e-3,
        start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 2, y: 3, z: 0 }, turning: still },
      }));
      const [flight] = masses;
      assert.ok(flight);
      for (const u of [0.1, 0.35, 0.6]) {
        assert.ok(Math.abs(at(flight, 0, u) - 2 * u) < 1e-9);
        assert.ok(Math.abs(at(flight, 1, u) - (1 + 3 * u - 4.905 * u * u)) < 1e-9);
      }
    }
  });

  test("a mass that rests over one region keeps its reserve", (): void => {
    const rest = { centre: { x: 0.05, y: 1, z: 0 }, velocity: still, turning: still };
    const { masses, reserves } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      bodies: Int32Array.of(0), gravity, phases: [phase(0, 0, 2, 480, [region(3, 0, 0.2)])], start: rest, end: rest, wishes: [], tolerance: 1e-3,
    }));
    assert.ok(Math.abs((reserves[0] ?? 0) - 0.15) < 1e-6);
    const [load] = masses[0]?.loads ?? [];
    assert.equal(load?.relation, 3);
    assert.ok(Math.abs((load?.force[6] ?? 0) - 480 * 9.81) < 1e-6);
  });

  test("weight passes from one region to the other without a jump", (): void => {
    const [left, right] = [region(0, -0.3, 0.05), region(1, 0.3, 0.05)];
    const { masses, reserves } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      bodies: Int32Array.of(0), gravity, wishes: [], tolerance: 1e-3,
      phases: [phase(0, 0, 1, 72, [left]), phase(1, 1, 1.4, 72, [left, right]), phase(2, 1.4, 2.4, 72, [right])],
      start: { centre: { x: -0.3, y: 1, z: 0 }, velocity: still, turning: still },
      end: { centre: { x: 0.3, y: 1, z: 0 }, velocity: still, turning: still },
    }));
    reserves.forEach((reserve) => assert.ok(reserve >= -1e-3));
    const [first, second, third] = masses;
    assert.ok(first && second && third);
    assert.ok(Math.abs(at(first, 0, 1) - at(second, 0, 0)) < 1e-9);
    assert.ok(Math.abs(at(second, 0, 0.4) - at(third, 0, 0)) < 1e-9);
  });

  test("a wish that would tip the bodies over is missed and stated", (): void => {
    const { missed, reserves } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      bodies: Int32Array.of(0), gravity, phases: [phase(0, 0, 4, 72, [region(0, 0, 0.1)])], end: null, tolerance: 1e-3,
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: still },
      wishes: [{ second: 4, centre: [0.5, null, null], statement: 7, rank: 1000, weight: 1 }],
    }));
    assert.ok((missed[0] ?? 0) > 0.1);
    assert.ok((reserves[0] ?? -1) >= -1e-3);
  });

  test("a flight that cannot arrive is refused with what is missing", (): void => {
    const [error] = refuseStaged(AutoMovieKinematicsMassMovement.move({
      bodies: Int32Array.of(0), gravity, phases: [phase(0, 0, 1, 72, [])], wishes: [], tolerance: 1e-3,
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 }, turning: still },
      end: { centre: { x: 1, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 }, turning: still },
    }));
    assert.equal(error?.kind, "missed");
  });
});

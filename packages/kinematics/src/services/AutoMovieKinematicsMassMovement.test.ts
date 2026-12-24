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

/** The last record of a phase, of which there may be several, or its first one. */
const pick = (masses: readonly IAutoMovieResolvedMass[], number: number, last: boolean): IAutoMovieResolvedMass => {
  const own = masses.filter((mass) => mass.phase === number);
  const one = own[last ? own.length - 1 : 0];
  assert.ok(one);
  return one;
};
const span = ({ interval }: IAutoMovieResolvedMass): number => interval.end - interval.start;
const place = (masses: readonly IAutoMovieResolvedMass[], axis: number, second: number): number => {
  const mass = masses.find(({ interval }) => second <= interval.end) ?? masses[masses.length - 1];
  assert.ok(mass);
  return at(mass, axis, second - mass.interval.start);
};
const constant = (end: number, values: readonly [number, number, number]): IAutoMovieStagedCurve =>
  ({ kind: "place", width: 3, times: Float64Array.of(0, end), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });
const point = (relation: number, x: number, y: number, normal: AutoMovieKinematicsMassMovement.IContact["at"]["normal"]): AutoMovieKinematicsMassMovement.IContact =>
  ({ at: { ...region(relation, 0, 0).at, normal, corners: [{ x, y, z: 0 }] }, moves: null });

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
    const [first, second, second2, third] = [pick(masses, 0, true), pick(masses, 1, false), pick(masses, 1, true), pick(masses, 2, false)];
    assert.ok(Math.abs(at(first, 0, span(first)) - at(second, 0, 0)) < 1e-9);
    assert.ok(Math.abs(at(second2, 0, span(second2)) - at(third, 0, 0)) < 1e-9);
    // Beside a change of contacts one of both bears everything, so none takes up a load in one instant.
    const share = (mass: IAutoMovieResolvedMass, relation: number, seconds: number): number => {
      const force = mass.loads.find((load) => load.relation === relation)?.force;
      return force ? (force[6] ?? 0) + (force[7] ?? 0) * seconds + (force[8] ?? 0) * seconds ** 2 + (force[9] ?? 0) * seconds ** 3 : 0;
    };
    assert.ok(Math.abs(share(second, 1, 0)) < 1e-3 && Math.abs(share(second2, 0, span(second2))) < 1e-3);
    assert.ok(Math.abs(share(second2, 1, span(second2)) - 72 * 9.81) < 1e-3);
  });

  test("points that take turns are passed as an inverted pendulum does, at any size", (): void => {
    for (const [aside, seconds, height] of [[0.1, 0.5, 0.9], [0.05, 0.3, 0.4], [1, 1.2, 6]] as const) {
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], end: null,
        phases: [
          phase(0, 0, seconds, 72, [point(0, aside, 0, { x: 0, y: 1, z: 0 })]),
          phase(1, seconds, 2 * seconds, 72, [point(1, -aside, 0, { x: 0, y: 1, z: 0 })]),
        ],
        start: { centre: { x: 0, y: height, z: 0 }, velocity: still, turning: null, acceleration: null },
        repeats: { shift: still, turn: 0 },
      });
      const rate: number = Math.sqrt(9.81 / height);
      for (const part of [0.1, 0.4, 0.8]) {
        const law: number = aside * (1 - Math.cosh(rate * seconds * (part - 0.5)) / Math.cosh((rate * seconds) / 2));
        assert.ok(Math.abs(place(masses, 0, part * seconds) - law) < 1e-8);
      }
    }
  });

  test("a mass that hangs from one point swings", (): void => {
    const length: number = 1.2;
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], end: null, phases: [phase(0, 0, 3, 72, [point(9, 0, 3, null)])],
      start: { centre: { x: 0.02, y: 3 - length, z: 0 }, velocity: still, turning: null, acceleration: null },
    });
    for (const second of [0.5, 1.7, 3])
      assert.ok(Math.abs(place(masses, 0, second) - 0.02 * Math.cos(Math.sqrt(9.81 / length) * second)) < 1e-4);
  });

  test("a push is taken up as far as the contacts reach", (): void => {
    for (const size of [0.1, 1, 8]) for (const part of [0.97, 1.03]) {
      const limit: number = 0.13 * size * Math.sqrt(9.81 / size);
      const answer = AutoMovieKinematicsMassMovement.move({ gravity, holds: [], tolerance: 1e-3 * size, groups: [{
        bodies: Int32Array.of(0), wishes: [], end: null, phases: [phase(0, 0, 2 * Math.sqrt(size), 72, [region(0, 0, 0.13 * size)])],
        start: { centre: { x: 0, y: size, z: 0 }, velocity: { x: part * limit, y: 0, z: 0 }, turning: null, acceleration: null },
      }] });
      assert.equal(answer.success, part < 1);
    }
  });

  test("a place outside the contacts is refused with at least its distance", (): void => {
    const miss = (seconds: number): number => {
      const [error] = refuseStaged(move({
        bodies: Int32Array.of(0), wishes: [], phases: [phase(0, 0, seconds, 72, [region(0, 0, 0.13)])],
        start: { centre: { x: 0, y: 0.9, z: 0 }, velocity: still, turning: null, acceleration: null },
        end: { centre: { x: 0.2, y: 0.9, z: 0 }, velocity: still, turning: null, acceleration: null },
      }));
      assert.equal(error?.kind, "missed");
      return Number(error?.value);
    };
    assert.ok(miss(1.8) > 0.0705);
    assert.ok(miss(1.8) > miss(8) && Math.abs(miss(8) - 0.07) < 1e-3);
  });

  test("a level force at a height moves the place of the load by its lever", (): void => {
    const rest = { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null };
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], start: rest, end: rest,
      phases: [{ ...phase(0, 0, 2, 50, [region(0, 0, 0.2)]), applied: [{ statement: 1, force: constant(2, [30, 0, 0]), moment: null, at: constant(2, [0, 1.4, 0]) }] }],
    });
    const [load] = masses[0]?.loads ?? [];
    assert.ok(Math.abs((load?.point[0] ?? 0) - (30 * 1.4) / (50 * 9.81)) < 1e-9);
    assert.ok(Math.abs((load?.force[0] ?? 0) + 30) < 1e-9);
  });

  test("a leap leaves and meets the ground without a load", (): void => {
    const [off, on] = [0.8, 0.8 + 2 * Math.sqrt(0.6 / 9.81)];
    const { masses, reserves } = alone({
      bodies: Int32Array.of(0), wishes: [],
      phases: [phase(0, 0, off, 72, [region(0, 0, 0.12)]), phase(1, off, on, 72, []), phase(2, on, 2.1, 72, [region(1, 1, 0.12)])],
      start: { centre: { x: 0, y: 0.9, z: 0 }, velocity: still, turning: null, acceleration: still },
      end: { centre: { x: 1, y: 0.9, z: 0 }, velocity: still, turning: null, acceleration: null },
    });
    assert.equal(reserves[1], Infinity);
    const [before, flight, after] = [pick(masses, 0, true), pick(masses, 1, false), pick(masses, 2, false)];
    assert.ok(Math.abs((flight.centre[8] ?? 0) + 4.905) < 1e-9);
    const up = before.loads[0]?.force ?? new Float64Array(18);
    const left: number = span(before);
    assert.ok(Math.abs((up[6] ?? 0) + (up[7] ?? 0) * left + (up[8] ?? 0) * left ** 2 + (up[9] ?? 0) * left ** 3) < 0.01);
    assert.ok(Math.abs(after.loads[0]?.force[6] ?? 1) < 0.01);
    assert.ok(Math.abs(at(before, 1, left) - at(flight, 1, 0)) < 1e-9 && Math.abs(place(masses, 0, 2.1) - 1) < 1e-6);
  });

  test("a thing that is gripped on the ground moves the load without a jump", (): void => {
    const [crate, reach] = [20, 0.45];
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [],
      phases: [
        phase(0, 0, 0.8, 70, [region(0, 0, 0.13)]),
        { ...phase(1, 0.8, 1.4, 90, [region(0, 0, 0.13), region(5, reach, 0.1)]), joins: [{ mass: crate, centre: { x: reach, y: 0.2, z: 0 }, velocity: still, acceleration: still, turning: still }] },
        phase(2, 1.4, 2.2, 90, [region(0, 0, 0.13)]),
      ],
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null },
      end: { centre: { x: 0.05, y: (70 + crate * 0.2) / 90, z: 0 }, velocity: still, turning: null, acceleration: null },
    });
    const total = (mass: IAutoMovieResolvedMass, seconds: number): readonly [force: number, moment: number] => {
      let [force, moment]: [number, number] = [0, 0];
      for (const load of mass.loads) {
        const read = (numbers: Float64Array, axis: number): number => at({ ...mass, centre: numbers }, axis, seconds);
        force += read(load.force, 1);
        moment += read(load.force, 1) * read(load.point, 0);
      }
      return [force, moment];
    };
    const before = pick(masses, 0, true);
    const [was, is] = [total(before, span(before)), total(pick(masses, 1, false), 0)];
    assert.ok(Math.abs(is[0] - was[0] - crate * 9.81) < 1e-4);
    assert.ok(Math.abs(is[1] - was[1] - crate * 9.81 * reach) < 1e-4);
  });

  test("a stated share is kept between the changes of the contacts", (): void => {
    const [left, right] = [region(0, -0.1, 0.05), region(1, 0.1, 0.05)];
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [],
      phases: [phase(0, 0, 0.5, 72, [left]), phase(1, 0.5, 1.5, 72, [left, { ...right, at: { ...right.at, share: 0.3 } }]), phase(2, 1.5, 2, 72, [left])],
      start: { centre: { x: -0.1, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null },
      end: { centre: { x: -0.05, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null },
    });
    const middle = masses.filter(({ phase: number }) => number === 1);
    const inner = middle[Math.floor(middle.length / 2)]?.loads.find(({ relation }) => relation === 1);
    assert.ok(Math.abs((inner?.force[6] ?? 0) - 0.3 * 72 * 9.81) < 1e-3);
  });

  test("one movement serves every size and runs both ways", (): void => {
    const walk = (size: number): AutoMovieKinematicsMassMovement.IGroup => {
      const [time, left, right] = [Math.sqrt(size), region(0, 0, 0.08 * size), region(1, 0.4 * size, 0.08 * size)];
      return {
        bodies: Int32Array.of(0), wishes: [],
        phases: [phase(0, 0, 0.8 * time, 70 * size ** 3, [left]), phase(1, 0.8 * time, time, 70 * size ** 3, [left, right]), phase(2, time, 1.9 * time, 70 * size ** 3, [right])],
        start: { centre: { x: 0, y: size, z: 0 }, velocity: still, turning: null, acceleration: null },
        end: { centre: { x: 0.4 * size, y: size, z: 0 }, velocity: still, turning: null, acceleration: null },
      };
    };
    const solve = (group: AutoMovieKinematicsMassMovement.IGroup, size: number): readonly IAutoMovieResolvedMass[] => {
      const [only] = acceptStaged(AutoMovieKinematicsMassMovement.move({ gravity, groups: [group], holds: [], tolerance: 1e-3 * size })).groups;
      assert.ok(only);
      return only.masses;
    };
    const one = solve(walk(1), 1);
    const { phases, start, end } = walk(1);
    assert.ok(end);
    const back = solve({
      ...walk(1), start: end, end: start,
      phases: [...phases].reverse().map((own, number) => ({ ...own, phase: number, interval: { start: 1.9 - own.interval.end, end: 1.9 - own.interval.start } })),
    }, 1);
    for (const second of [0.3, 0.9, 1.4]) {
      assert.ok(Math.abs(place(back, 0, 1.9 - second) - place(one, 0, second)) < 1e-6);
      for (const size of [0.02, 4, 30])
        assert.ok(Math.abs(place(solve(walk(size), size), 0, second * Math.sqrt(size)) / size - place(one, 0, second)) < 1e-6);
    }
  });

  test("the load stays where contacts are pressed by habit until a wish needs more", (): void => {
    const own = region(0, 0, 0.1);
    const habit = [{ x: -0.02, y: 0, z: -0.02 }, { x: 0.02, y: 0, z: -0.02 }, { x: 0.02, y: 0, z: 0.02 }, { x: -0.02, y: 0, z: 0.02 }];
    const ask = (x: number): AutoMovieKinematicsMassMovement.IMovement => alone({
      bodies: Int32Array.of(0), end: null, phases: [phase(0, 0, 3, 72, [{ ...own, at: { ...own.at, habit } }])],
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null },
      wishes: [{ second: 3, centre: [x, null, null], statement: 7, rank: 1000, weight: 1 }],
    });
    const [near, far] = [ask(0.015), ask(0.08)];
    assert.ok((near.reserves[0] ?? 0) > 0.0799 && (far.reserves[0] ?? 1) < 0.05);
    assert.ok((near.missed[0] ?? 1) < 1e-6 && (far.missed[0] ?? 1) < 1e-6);
    assert.deepEqual([...(far.held[0] ?? [0])], []);
  });

  test("a base that stands is kept, and one that leaves its contacts is corrected", (): void => {
    const ends = { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null };
    // Out by the reach and back over 4 seconds, with rests at both ends and in the middle.
    const sway = (reach: number): IAutoMovieStagedCurve => ({
      kind: "place", width: 3, times: Float64Array.of(0, 2, 4),
      coefficients: Float64Array.of(
        0, 0, (3 * reach) / 4, -reach / 4, 1, 0, 0, 0, 0, 0, 0, 0,
        reach, 0, (-3 * reach) / 4, reach / 4, 1, 0, 0, 0, 0, 0, 0, 0,
      ),
    });
    const follow = (reach: number): AutoMovieKinematicsMassMovement.IMovement => alone({
      bodies: Int32Array.of(0), wishes: [], start: ends, end: ends, base: sway(reach), phases: [phase(0, 0, 4, 72, [region(0, 0, 0.1)])],
    });
    const [kept, moved] = [follow(0.05), follow(0.15)];
    for (const [second, part] of [[1, 0.5], [2, 1], [3, 0.5]] as const)
      assert.ok(Math.abs(place(kept.masses, 0, second) - 0.05 * part) < 1e-5);
    assert.ok(place(moved.masses, 0, 2) < 0.12 && (moved.reserves[0] ?? -1) > -1e-6);
    assert.ok(Math.abs(place(moved.masses, 0, 4)) < 1e-9);
  });

  test("a mass that slides on ice has no path", (): void => {
    const own = region(0, 0, 0.3);
    const [error] = refuseStaged(move({
      bodies: Int32Array.of(0), wishes: [], phases: [phase(0, 0, 0.6, 72, [{ ...own, at: { ...own.at, friction: 0.01 } }])],
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null },
      end: { centre: { x: 0.03, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null },
    }));
    assert.equal(error?.kind, "unsupported");
    assert.ok(Number(error?.value) > 0.01);
  });

  test("a wish that would tip the bodies over is missed and stated", (): void => {
    const { missed, held, reserves } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 4, 72, [region(0, 0, 0.1)])], end: null,
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null },
      wishes: [{ second: 4, centre: [0.5, null, null], statement: 7, rank: 1000, weight: 1 }],
    });
    assert.ok((missed[0] ?? 0) > 0.1);
    assert.deepEqual([...(held[0] ?? [])], [0]);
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

  test("waiting for the general form: two that lean back on one hold pull with equal and opposite forces", (): void => {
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

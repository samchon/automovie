import type {
  IAutoMovieResolvedMass,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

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

const move = (...groups: readonly AutoMovieKinematicsMassMovement.IGroup[]): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer, AutoMovieKinematicsMassMovement.IAnswer> =>
  AutoMovieKinematicsMassMovement.move({ gravity, groups, holds: [], tolerance: 1e-3 });
const alone = (group: AutoMovieKinematicsMassMovement.IGroup): AutoMovieKinematicsMassMovement.IMovement => {
  const [only] = acceptStaged(move(group)).groups;
  assert.ok(only);
  return only;
};

/** What passes its bounds: the first miss that is told, and the movement of the first group that is drawn all the same. */
const beyond = (answer: ReturnType<typeof move>): { readonly value: number; readonly drawn: AutoMovieKinematicsMassMovement.IMovement } => {
  const [error] = refuseStaged(answer);
  const [drawn] = answer.value.groups;
  assert.equal(error?.kind, "missed", error?.reason);
  assert.ok(drawn && drawn.masses.length > 0);
  return { value: Number(error?.value), drawn };
};

/** A wish for places along directions of the world. */
const wish = (second: number, ...along: readonly (readonly [x: number, y: number, z: number, place: number])[]): AutoMovieKinematicsMassMovement.IWish =>
  ({ second, along: along.map(([x, y, z, place]) => ({ direction: { x, y, z }, place })), statement: 7, rank: 1000, weight: 1 });

const rest = (x: number, y: number): AutoMovieKinematicsMassMovement.IState => ({ centre: { x, y, z: 0 }, velocity: still, turning: null, acceleration: null });

/** A mass of 0 that moves along changes no law, and asks for the form with whole forces. */
const general = (one: AutoMovieKinematicsMassMovement.IPhase): AutoMovieKinematicsMassMovement.IPhase => ({ ...one, carried: new Float64Array(9) });

/** The force of a relation in a record, at its begin or at the seconds from there. */
const held = (mass: IAutoMovieResolvedMass | undefined, relation: number, axis: number, seconds: number = 0): number => {
  const force = mass?.loads.find((load) => load.relation === relation)?.force;
  return mass && force ? at({ ...mass, centre: force }, axis, seconds) : Number.NaN;
};

/** Velocity of the centre, or with `twice` its acceleration. */
const pace = (mass: IAutoMovieResolvedMass, axis: number, seconds: number, twice: boolean = false): number => {
  const [, k1 = 0, k2 = 0, k3 = 0, k4 = 0, k5 = 0] = mass.centre.subarray(6 * axis, 6 * axis + 6);
  const [grown, faded] = [k4 * Math.exp(mass.rate * seconds), k5 * Math.exp(-mass.rate * seconds)];
  return twice ? 2 * k2 + 6 * k3 * seconds + mass.rate ** 2 * (grown + faded) : k1 + 2 * k2 * seconds + 3 * k3 * seconds ** 2 + mass.rate * (grown - faded);
};

/** Sum of all loads of a record and of their moments about the centre. */
const gather = (mass: IAutoMovieResolvedMass, seconds: number): { readonly force: readonly number[]; readonly moment: readonly number[] } => {
  const read = (numbers: Float64Array, axis: number): number => at({ ...mass, centre: numbers }, axis, seconds);
  const [force, moment]: readonly [number[], number[]] = [[0, 0, 0], [0, 0, 0]];
  for (const load of mass.loads) {
    const pushed: readonly number[] = [0, 1, 2].map((axis) => read(load.force, axis));
    const arm: readonly number[] = [0, 1, 2].map((axis) => read(load.point, axis) - read(mass.centre, axis));
    for (const axis of [0, 1, 2]) {
      const [next, after] = [(axis + 1) % 3, (axis + 2) % 3];
      force[axis]! += pushed[axis]!;
      moment[axis]! += arm[next]! * pushed[after]! - arm[after]! * pushed[next]! + (load.moment ? read(load.moment, axis) : 0);
    }
  }
  return { force, moment };
};

/** Weight, loads and the change of motion sum to 0, and so do their moments about the centre, for bodies of one size in metres. */
const balance = (masses: readonly IAutoMovieResolvedMass[], size: number = 1): void => {
  for (const mass of masses) for (const seconds of [0, span(mass) / 2, span(mass)]) {
    const { force, moment } = gather(mass, seconds);
    const left: readonly number[] = force.map((one, axis) => one - mass.mass * (pace(mass, axis, seconds, true) + (axis === 1 ? 9.81 : 0)));
    assert.ok(Math.hypot(...left) < 0.02 * mass.mass * 9.81 && Math.hypot(...moment) < 2e-3 * size * mass.mass * 9.81);
  }
};

/** A site of the given half length along X and half width, on a plane that may lean. */
const pad = (
  relation: number,
  [x, y, z]: readonly [number, number, number],
  [long, wide]: readonly [number, number],
  normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
): AutoMovieKinematicsMassMovement.IContact => ({
  at: {
    ...region(relation, 0, 0).at, normal,
    corners: ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => ({ x: x + a * long, y: y - (normal.x * a * long + normal.z * b * wide) / normal.y, z: z + b * wide })),
  },
  moves: null,
});

/** Integral of the squared level acceleration that the loads give, by the rule of Simpson. */
const effort = (masses: readonly IAutoMovieResolvedMass[]): number => masses.reduce((sum, mass) => {
  const square = (seconds: number): number => {
    const [x = 0, , z = 0] = gather(mass, seconds).force;
    return (x / mass.mass) ** 2 + (z / mass.mass) ** 2;
  };
  return sum + [0, 1, 2, 3].reduce((part, cell) => {
    const [from, step] = [(cell * span(mass)) / 4, span(mass) / 4];
    return part + (step / 6) * (square(from) + 4 * square(from + step / 2) + square(from + step));
  }, 0);
}, 0);

/** Numbers from 0 to 1 that are the same on every run. */
const prepareDraw = (seed: number): (() => number) => {
  let state: number = seed;
  return (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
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
    const calm = { centre: { x: 0.05, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null };
    const { masses, reserves } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 2, 480, [region(3, 0, 0.2)])], start: calm, end: calm, wishes: [],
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
      if (answer.success) continue;
      // The law of the inverted pendulum asks for contacts that reach 3 % farther.
      const { drawn, value } = beyond(answer);
      assert.ok(Math.abs(value - 0.03 * 0.13 * size) < 2e-3 * size, `${value} m at a size of ${size} m`);
      balance(drawn.masses, size);
    }
  });

  test("a place outside the contacts is reached, and told with at least its distance", (): void => {
    const miss = (seconds: number): number => {
      const { drawn, value } = beyond(move({
        bodies: Int32Array.of(0), wishes: [], phases: [phase(0, 0, seconds, 72, [region(0, 0, 0.13)])],
        start: { centre: { x: 0, y: 0.9, z: 0 }, velocity: still, turning: null, acceleration: null },
        end: { centre: { x: 0.2, y: 0.9, z: 0 }, velocity: still, turning: null, acceleration: null },
      }));
      assert.ok(Math.abs(place(drawn.masses, 0, seconds) - 0.2) < 1e-6);
      balance(drawn.masses);
      return value;
    };
    assert.ok(miss(1.8) > 0.0705);
    assert.ok(miss(1.8) > miss(8) && Math.abs(miss(8) - 0.07) < 1e-3);
  });

  test("a level force at a height moves the place of the load by its lever", (): void => {
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1),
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
      wishes: [wish(3, [1, 0, 0, x])],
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
    assert.ok(place(moved.masses, 0, 2) < 0.12 && (moved.reserves[0] ?? -1) >= -1e-3);
    assert.ok(Math.abs(place(moved.masses, 0, 4)) < 1e-9);
  });

  test("a mass on ice goes only as fast as its friction pushes", (): void => {
    const own = region(0, 0, 0.3);
    const slide = (seconds: number): AutoMovieKinematicsMassMovement.IGroup => ({
      bodies: Int32Array.of(0), wishes: [], phases: [phase(0, 0, seconds, 72, [{ ...own, at: { ...own.at, friction: 0.01 } }])],
      start: rest(0, 1), end: rest(0.03, 1),
    });
    // From rest to rest 0.03 metres ask for at least 4 * 0.03 / T^2, and friction gives 0.0981 m/s^2.
    assert.ok(Math.abs(place(beyond(move(slide(0.6))).drawn.masses, 0, 0.6) - 0.03) < 1e-6);
    const { masses } = alone(slide(1.25));
    // Without the friction the least squares would begin with 6 * 0.03 / T^2 * 72 = 8.3 N.
    assert.ok(Math.abs((masses[0]?.loads[0]?.force[0] ?? 0) - 0.01 * 72 * 9.81) < 0.3);
    for (const { loads } of masses) assert.ok(Math.abs(loads[0]?.force[0] ?? 1) <= 0.01 * (loads[0]?.force[6] ?? 0) + 0.05);
    assert.ok(Math.abs(place(masses, 0, 1.25) - 0.03) < 1e-6);
  });

  test("a sled is slowed by its friction in motion alone, whatever its weight", (): void => {
    for (const mass of [0.5, 72, 20000]) {
      const contact: AutoMovieKinematicsMassMovement.IContact = { ...region(0, 0, 5), slides: [{ interval: { start: 0, end: 1 }, friction: 0.2, against: constant(1, [-1, 0, 0]) }] };
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], end: null, phases: [phase(0, 0, 1, mass, [contact])],
        start: { ...rest(0, 1), velocity: { x: 2, y: 0, z: 0 } },
      });
      for (const second of [0.25, 0.5, 1]) assert.ok(Math.abs(place(masses, 0, second) - (2 * second - 0.981 * second ** 2)) < 5e-3);
      assert.ok(Math.abs(held(masses[0], 0, 0) / (mass * 9.81) + 0.2) < 5e-3);
      balance(masses);
    }
  });

  /** A contact on an axle along X that passes on up to so many newtons, over one second. */
  const axle = (most: number | null): AutoMovieKinematicsMassMovement.IContact => {
    const bound = (value: number): IAutoMovieStagedCurve => ({ kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(value, 0, 0, 0) });
    return { ...region(0, 0, 1), passes: { along: constant(1, [1, 0, 0]), least: most === null ? null : bound(-most), most: most === null ? null : bound(most) } };
  };

  test("a push moves a mass on free wheels as if no ground were there, and one across them is held", (): void => {
    for (const [push, x] of [[[72, 0, 0], 0.5], [[0, 0, 72], 0]] as const) {
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], end: null, start: rest(0, 1),
        phases: [{ ...phase(0, 0, 1, 72, [axle(0)]), applied: [{ statement: 1, force: constant(1, push), moment: null, at: constant(1, [0, 1, 0]) }] }],
      });
      assert.ok(Math.abs(place(masses, 0, 1) - x) < 5e-3);
      assert.ok(Math.abs(held(masses[0], 0, 0)) < 0.5);
    }
  });

  test("an axle of unknown strength holds, and is named with the force that it was taken to pass on", (): void => {
    const pushed = (contact: AutoMovieKinematicsMassMovement.IContact, newtons: number) => move({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1),
      phases: [{ ...phase(0, 0, 1, 72, [contact]), applied: [{ statement: 1, force: constant(1, [newtons, 0, 0]), moment: null, at: constant(1, [0, 1, 0]) }] }],
    });
    const answer = pushed(axle(null), 72);
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ kind }) => kind), ["missing"]);
    assert.ok(Math.abs(Number(answer.warnings?.[0]?.value) - 72) < 1);
    const quiet = pushed(axle(null), 0);
    assert.ok(quiet.success && !quiet.warnings?.length);
    const known = pushed(axle(100), 72);
    assert.ok(known.success && !known.warnings?.length);
  });

  test("a force that is stated over time is given at every second", (): void => {
    const rises = 72 * 9.81 * 0.5;
    const load: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0.25 * rises, rises, 0, 0) };
    const left = region(0, -0.2, 0.15);
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: null, phases: [phase(0, 0, 1, 72, [{ ...left, at: { ...left.at, force: 0.25 * rises }, load }, region(1, 0.2, 0.15)])],
    });
    for (const mass of masses) for (const seconds of [0, span(mass) / 2, span(mass)])
      assert.ok(Math.abs(held(mass, 0, 1, seconds) - rises * (0.25 + mass.interval.start + seconds)) < 0.01 * 72 * 9.81);
    balance(masses);
  });

  test("the form with whole forces takes the least squared acceleration", (): void => {
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0.1, 1), phases: [general(phase(0, 0, 1.5, 72, [region(0, 0, 0.3)]))],
    });
    for (const part of [0.2, 0.5, 0.9]) assert.ok(Math.abs(place(masses, 0, 1.5 * part) - 0.1 * part * part * (3 - 2 * part)) < 1e-5);
    balance(masses);
  });

  test("a mass over one point falls as an inverted pendulum, in the form with whole forces too", (): void => {
    const { masses, untested } = alone({
      bodies: Int32Array.of(0), wishes: [], end: null, phases: [general(phase(0, 0, 0.6, 72, [point(0, 0, 0, { x: 0, y: 1, z: 0 })]))],
      start: { centre: { x: 0.02, y: 1, z: 0 }, velocity: still, turning: null, acceleration: null },
    });
    assert.ok(Math.abs(place(masses, 0, 0.6) - 0.02 * Math.cosh(0.6 * Math.sqrt(9.81))) < 3e-3);
    // A point gives no moment, at no second between the knots either.
    for (const mass of masses) for (let step: number = 0; step <= 40; step += 1)
      assert.ok(Math.hypot(...gather(mass, (step / 40) * span(mass)).moment) < 2e-3 * 72 * 9.81);
    assert.ok(untested.some(({ part }) => part === "rest"));
  });

  test("a fluid that moves along lowers the push that contacts can take up", (): void => {
    const [mass, fluid, reach] = [72, 72, 0.13];
    // By (m + k) x'' = m g (x - p) / h the mass can stop from less than reach * sqrt(m g / ((m + k) h)).
    const limit: number = reach * Math.sqrt((mass * 9.81) / (mass + fluid));
    for (const part of [0.95, 1.03]) {
      const answer = move({
        bodies: Int32Array.of(0), wishes: [], end: null,
        phases: [{ ...phase(0, 0, 2, mass, [region(0, 0, reach)]), carried: Float64Array.of(fluid, 0, 0, 0, fluid, 0, 0, 0, fluid) }],
        start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: part * limit, y: 0, z: 0 }, turning: null, acceleration: null },
      });
      assert.equal(answer.success, part < 1);
      if (!answer.success) beyond(answer);
    }
  });

  test("two walls bear a mass between them by friction alone", (): void => {
    const wall = (relation: number, side: number, friction: number): AutoMovieKinematicsMassMovement.IContact => ({
      at: {
        ...region(relation, 0, 0).at, normal: { x: -side, y: 0, z: 0 }, friction,
        corners: [[0.9, -0.1], [1.1, -0.1], [1.1, 0.1], [0.9, 0.1]].map(([y = 0, z = 0]) => ({ x: 0.5 * side, y, z })),
      }, moves: null,
    });
    const brace = (friction: number): AutoMovieKinematicsMassMovement.IGroup => ({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1), phases: [phase(0, 0, 1, 72, [wall(0, -1, friction), wall(1, 1, friction)])],
    });
    const { masses } = alone(brace(0.6));
    balance(masses);
    for (const { loads } of masses) {
      const [left, right] = [loads[0]?.force[0] ?? 0, loads[1]?.force[0] ?? 0];
      assert.ok(Math.abs(left + right) < 1e-3 * 72 * 9.81);
      // Both push at least so hard that friction bears half the weight each.
      assert.ok(left > (0.99 * 72 * 9.81) / (2 * 0.6));
    }
    // Without friction nothing bears the weight. The mass stays all the same, and the loads say what it would take.
    const { drawn } = beyond(move(brace(0)));
    assert.ok(Math.abs(place(drawn.masses, 1, 1) - 1) < 1e-6);
    balance(drawn.masses);
  });

  test("loads that nothing can bear are written in no finer parts than their balance needs, at any size", (): void => {
    for (const size of [0.1, 1, 10]) {
      const end: number = 0.4 * Math.sqrt(size);
      const own = (relation: number, x: number): AutoMovieKinematicsMassMovement.IContact => pad(relation, [x * size, 0, 0], [0.1 * size, 0.1 * size]);
      const answer = AutoMovieKinematicsMassMovement.move({
        gravity, holds: [], tolerance: 1e-3 * size,
        groups: [{ bodies: Int32Array.of(0), wishes: [], start: rest(0, size), end: rest(size, size), phases: [general(phase(0, 0, end, 72, [own(0, 0), own(1, 0.5)]))] }],
      });
      refuseStaged(answer);
      const { masses } = answer.value.groups[0]!;
      balance(masses, size);
      // At one height the moment bends by the weight times the level acceleration, some 40 metres per second squared.
      // Over `h` a straight one misses by an eighth of that times `h * h`, so 7 milliseconds are enough at size 1.
      for (const mass of masses) assert.ok(span(mass) > end / 256);
    }
  });

  test("a mass climbs from one step to the next", (): void => {
    const [low, step] = [region(0, -0.2, 0.05), region(1, 0.2, 0.05)];
    const high: AutoMovieKinematicsMassMovement.IContact = { ...step, at: { ...step.at, corners: step.at.corners.map((corner) => ({ ...corner, y: 0.17 })) } };
    const { masses, reserves } = alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(-0.2, 1), end: rest(0.2, 1.17),
      phases: [phase(0, 0, 1, 72, [low]), phase(1, 1, 1.4, 72, [low, high]), phase(2, 1.4, 2.4, 72, [high])],
    });
    balance(masses);
    reserves.forEach((reserve) => assert.ok(reserve >= -1e-3));
    assert.ok(Math.abs(place(masses, 0, 2.4) - 0.2) < 1e-6 && Math.abs(place(masses, 1, 2.4) - 1.17) < 1e-6);
  });

  test("a pull is that of the whole contact, however many corners outline it", (): void => {
    // The front edge presses with N and the rear one pulls with P, N - P = m g, so the centre reaches 0.1 (1 + 2 P / (m g)).
    const reach: number = 0.1 * (1 + (2 * 100) / (72 * 9.81));
    const own = region(0, 0, 0.1);
    for (const away of [-0.003, 0.003]) {
      const lean = rest(reach + away, 1);
      const answer = move({ bodies: Int32Array.of(0), wishes: [], start: lean, end: lean, phases: [phase(0, 0, 1, 72, [{ ...own, at: { ...own.at, pull: 100 } }])] });
      assert.equal(answer.success, away < 0);
      balance(answer.success ? answer.value.groups[0]?.masses ?? [] : beyond(answer).drawn.masses);
    }
  });

  test("a limited contact bears what the lever leaves to it", (): void => {
    // The right one presses at 0.25 at most and the left one at -0.35, so at 0.15 the left one gets a sixth of the weight at least.
    const least: number = (72 * 9.81) / 6;
    for (const part of [0.9, 1.2]) {
      const [left, right] = [region(0, -0.3, 0.05), region(1, 0.3, 0.05)];
      const answer = move({
        bodies: Int32Array.of(0), wishes: [], start: rest(0.15, 1), end: rest(0.15, 1),
        phases: [general(phase(0, 0, 1, 72, [{ ...left, at: { ...left.at, most: part * least } }, right]))],
      });
      assert.equal(answer.success, part > 1);
      const { masses } = answer.success ? answer.value.groups[0]! : beyond(answer).drawn;
      balance(masses);
      if (!answer.success) continue;
      for (const { loads } of masses) assert.ok((loads[0]?.force[6] ?? Infinity) <= part * least + 0.1);
    }
  });

  test("a mass rides on a contact that moves, and on one that turns", (): void => {
    const [seconds, way, turn] = [2, 0.4, 0.2];
    const smooth = (size: number): readonly number[] => [0, 0, (3 * size) / seconds ** 2, (-2 * size) / seconds ** 3];
    const none: readonly number[] = [0, 0, 0, 0];
    const ride = (shift: IAutoMovieStagedCurve | null, attitude: IAutoMovieStagedCurve | null, x: number, end: AutoMovieKinematicsMassMovement.IState): AutoMovieKinematicsMassMovement.IMovement => alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(x, 1), end,
      phases: [general(phase(0, 0, seconds, 72, [{
        ...region(0, x, 0.1),
        moves: { body: 1, interval: { start: 0, end: seconds }, holder: -1, place: shift, attitude, coordinates: [], still: new Float64Array(0) },
      }]))],
    });
    const times: Float64Array = Float64Array.of(0, seconds);
    const moved = ride({ kind: "place", width: 3, times, coefficients: Float64Array.from([...smooth(way), ...none, ...none]) }, null, 0, rest(way, 1));
    balance(moved.masses);
    for (const { interval: { start }, loads } of moved.masses) {
      const part: number = start / seconds;
      assert.ok(Math.abs((loads[0]?.point[0] ?? Infinity) - way * part * part * (3 - 2 * part)) < 0.101);
    }

    // The quaternion (0, k, 0, 1) turns by 2 atan(k) about the upright line through the origin.
    const angle: number = 2 * Math.atan(turn);
    const turned = ride(null, { kind: "attitude", width: 4, times, coefficients: Float64Array.from([...none, ...smooth(turn), ...none, 1, 0, 0, 0]) }, 0.5,
      { ...rest(0.5 * Math.cos(angle), 1), centre: { x: 0.5 * Math.cos(angle), y: 1, z: -0.5 * Math.sin(angle) } });
    balance(turned.masses);
    assert.ok(Math.abs(place(turned.masses, 2, seconds) + 0.5 * Math.sin(angle)) < 1e-6);
    assert.ok(turned.untested.some(({ part }) => part === "contacts"));
  });

  test("a wish that would tip the bodies over is missed and stated", (): void => {
    const { missed, held, reserves } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 4, 72, [region(0, 0, 0.1)])], end: null,
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: still, turning: still, acceleration: null },
      wishes: [wish(4, [1, 0, 0, 0.5])],
    });
    assert.ok((missed[0] ?? 0) > 0.1);
    assert.deepEqual([...(held[0] ?? [])], [0]);
    assert.ok((reserves[0] ?? -1) >= -1e-3);
  });

  test("a wish aslant is met by height and level movement together, and leaves the rest free", (): void => {
    const [ahead, up]: readonly [number, number] = [0.6, 0.8];
    for (const change of [(one: AutoMovieKinematicsMassMovement.IPhase): AutoMovieKinematicsMassMovement.IPhase => one, general]) {
      const { masses, missed, held: against } = alone({
        bodies: Int32Array.of(0), phases: [change(phase(0, 0, 3, 72, [region(0, 0, 0.3)]))], end: null, start: rest(0, 1),
        wishes: [wish(3, [ahead, up, 0, up + 0.05])],
      });
      const [x, y] = [place(masses, 0, 3), place(masses, 1, 3)];
      assert.ok((missed[0] ?? 1) <= 1e-3 && against[0]?.length === 0);
      assert.ok(Math.abs(ahead * x + up * y - up - 0.05) <= 1e-3);
      // The shortest way from the place at rest goes along the direction itself.
      assert.ok(Math.abs(x - 0.05 * ahead) < 2e-3 && Math.abs(y - 1 - 0.05 * up) < 2e-3);
    }
  });

  test("the height brings what the contacts keep from going aside", (): void => {
    const { masses, missed } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 3, 72, [region(0, 0, 0.02)])], end: null, start: rest(0, 1),
      wishes: [wish(3, [0.6, 0.8, 0, 0.8 + 0.1])],
    });
    assert.ok((missed[0] ?? 1) <= 1e-3);
    assert.ok(place(masses, 0, 3) < 0.03 && place(masses, 1, 3) > 1 + (0.1 - 0.6 * 0.03) / 0.8 - 2e-3);
  });

  test("a level wish aslant to the axes of the world leaves the other level direction free", (): void => {
    const { masses, missed } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 3, 72, [region(0, 0, 0.3)])], end: null, start: rest(0, 1),
      wishes: [wish(3, [0.6, 0, 0.8, 0.1])],
    });
    assert.ok((missed[0] ?? 1) <= 1e-3);
    assert.ok(Math.abs(place(masses, 0, 3) - 0.06) < 1e-3 && Math.abs(place(masses, 2, 3) - 0.08) < 1e-3 && Math.abs(place(masses, 1, 3) - 1) < 1e-9);
  });

  test("a flight that cannot arrive falls as it does, and is told with what is missing", (): void => {
    const { drawn, value } = beyond(move({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 72, [])], wishes: [],
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 }, turning: still, acceleration: null },
      end: { centre: { x: 1, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 }, turning: still, acceleration: null },
    }));
    assert.ok(Math.abs(value - 4.905) < 1e-3 && Math.abs(place(drawn.masses, 1, 1) + 3.905) < 1e-6);
  });

  test("two that lean back on one hold pull with equal and opposite forces", (): void => {
    const lean = (side: number, relation: number): AutoMovieKinematicsMassMovement.IGroup => ({
      bodies: Int32Array.of(relation), phases: [phase(0, 0, 2, 72, [region(relation, 0.5 * side, 0.05)])], end: rest(0.7 * side, 1), wishes: [],
      // Both stand still at the begin, so nothing but the pull bears their lean there.
      start: { ...rest(0.7 * side, 1), acceleration: still },
    });
    const pull = (most: number | null): AutoMovieKinematicsMassMovement.IProps => ({
      gravity, tolerance: 1e-3, groups: [lean(-1, 0), lean(1, 1)],
      holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: 2 }, at: constant(2, [0, 1, 0]), turns: false, most }],
    });
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move(pull(null)));
    groups.forEach(({ masses }) => balance(masses));
    const [left, right] = groups.map((group) => held(group.masses[0], 9, 0));
    // The outer edge of each contact is 0.15 metres inside the mass, and the hold is 1 metre above it.
    const least: number = 72 * 9.81 * 0.15;
    assert.ok(left !== undefined && right !== undefined && Math.abs(left + right) < 1e-6);
    assert.ok(left > least - 1 && left < least + 1);
    // A hold that bears less than that does not keep them, and what it lacks is told.
    const weak = AutoMovieKinematicsMassMovement.move(pull(0.9 * least));
    beyond(weak);
    assert.equal(weak.value.groups.length, 2);
    for (const { masses } of weak.value.groups) {
      balance(masses);
      for (const mass of masses) assert.ok(Math.hypot(...[0, 1, 2].map((axis) => held(mass, 9, axis))) < 0.91 * least);
    }
  });

  test("one that is carried gives its weight and its lever to what carries it", (): void => {
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3,
      groups: [
        { bodies: Int32Array.of(0), wishes: [], start: { ...rest(0, 2), acceleration: still }, end: rest(0, 2), phases: [phase(0, 0, 1, 60, [])] },
        { bodies: Int32Array.of(1), wishes: [], start: { ...rest(0, 1), acceleration: still }, end: rest(0, 1), phases: [phase(0, 0, 1, 400, [region(0, 0, 0.3)])] },
      ],
      holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: 1 }, at: constant(1, [-0.1, 1.7, 0]), turns: true, most: null }],
    }));
    const [rider, carrier] = groups;
    assert.ok(rider && carrier);
    balance(rider.masses);
    balance(carrier.masses);
    assert.ok(Math.abs(held(rider.masses[0], 9, 1) - 60 * 9.81) < 0.1 && Math.abs(held(carrier.masses[0], 9, 1) + 60 * 9.81) < 0.1);
    assert.ok(Math.abs((rider.masses[0]?.loads[0]?.moment?.[12] ?? 0) - 60 * 9.81 * 0.1) < 0.1);
    assert.ok(Math.abs(held(carrier.masses[0], 0, 1) - 460 * 9.81) < 0.1);
    assert.equal(rider.reserves[0], Infinity);
  });

  test("two that can stand alone do not lean on their hold", (): void => {
    const stand = (x: number, relation: number): AutoMovieKinematicsMassMovement.IGroup =>
      ({ bodies: Int32Array.of(relation), wishes: [], start: rest(x, 1), end: rest(x, 1), phases: [phase(0, 0, 1, 72, [region(relation, x, 0.1)])] });
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, groups: [stand(-0.4, 0), stand(0.4, 1)],
      holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: 1 }, at: constant(1, [0, 1, 0]), turns: false, most: null }],
    }));
    for (const { masses } of groups) for (const mass of masses) assert.ok([0, 1, 2].every((axis) => Math.abs(held(mass, 9, axis)) < 0.1));
  });

  test("one that is caught out of the air loads the hold from 0", (): void => {
    const [fall, end] = [0.3, 1.2];
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3,
      groups: [
        { bodies: Int32Array.of(0), wishes: [], start: rest(0, 2.4), end: rest(0, 1.3), phases: [phase(0, 0, fall, 60, []), phase(1, fall, end, 60, [])] },
        { bodies: Int32Array.of(1), wishes: [], start: rest(0, 1), end: rest(0, 1), phases: [phase(0, 0, end, 90, [region(0, 0, 0.3)])] },
      ],
      holds: [{ relation: 9, a: 0, b: 1, interval: { start: fall, end }, at: constant(end, [0, 1.5, 0]), turns: true, most: null }],
    }));
    const [caught, catcher] = groups;
    assert.ok(caught && catcher);
    balance(caught.masses);
    balance(catcher.masses);
    assert.ok(Math.abs(held(pick(caught.masses, 1, false), 9, 1)) < 1);
    assert.ok(Math.abs(place(caught.masses, 1, fall) - (2.4 - 4.905 * fall * fall)) < 1e-6 && Math.abs(place(caught.masses, 1, end) - 1.3) < 1e-6);
    // Over the catch the hold gives the weight and takes the speed of the fall.
    const given: number = caught.masses.filter(({ phase: number }) => number === 1).reduce((sum, mass) => {
      const [first = 0, rate = 0] = mass.loads[0]?.force.subarray(6, 8) ?? [];
      return sum + span(mass) * (first + (rate * span(mass)) / 2);
    }, 0);
    assert.ok(Math.abs(given - 60 * 9.81 * end) < 1);
  });

  test("a hold acts while both are there, and the rest of it is told", (): void => {
    const stand = (relation: number, end: number): AutoMovieKinematicsMassMovement.IGroup =>
      ({ bodies: Int32Array.of(relation), wishes: [], start: rest(0, 1), end: rest(0, 1), phases: [phase(0, 0, end, 72, [region(relation, 0, 0.1)])] });
    const answer = AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, groups: [stand(0, 1), stand(1, 2)],
      holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: 2 }, at: constant(2, [0, 1, 0]), turns: false, most: null }],
    });
    const [error] = refuseStaged(answer);
    assert.equal(error?.kind, "range");
    const [first, second] = answer.value.groups;
    assert.ok(first && second);
    assert.ok(first.masses.every(({ loads }) => loads.some(({ relation }) => relation === 9)));
    assert.ok(second.masses.every(({ interval, loads }) => loads.some(({ relation }) => relation === 9) === interval.end <= 1 + 1e-9));
    [first, second].forEach(({ masses }) => balance(masses));
  });

  test("a group without a mass has no movement, and the others have theirs", (): void => {
    const stand = (relation: number, mass: number): AutoMovieKinematicsMassMovement.IGroup =>
      ({ bodies: Int32Array.of(relation), wishes: [wish(1, [1, 0, 0, 0])], start: rest(0, 1), end: null, phases: [phase(0, 0, 1, mass, [region(relation, 0, 0.1)])] });
    const answer = move(stand(0, 0), stand(1, 72));
    const [error] = refuseStaged(answer);
    assert.equal(error?.kind, "range");
    const [empty, whole] = answer.value.groups;
    assert.ok(empty && whole);
    assert.equal(empty.masses.length, 0);
    assert.deepEqual([...empty.missed], [Infinity]);
    assert.ok(whole.masses.length > 0 && (whole.missed[0] ?? 1) < 1e-3);
  });

  test("a phase without a length is named and changes nothing", (): void => {
    const group = (phases: readonly AutoMovieKinematicsMassMovement.IPhase[]): AutoMovieKinematicsMassMovement.IGroup =>
      ({ bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0.05, 1), phases });
    const own = region(0, 0, 0.2);
    const [first, last] = [general(phase(0, 0, 1, 72, [own])), general(phase(1, 1, 2, 72, [own]))];
    const plain = alone(group([first, last])).masses;
    const answer = move(group([first, phase(2, 1, 1, 72, []), last]));
    assert.equal(refuseStaged(answer)[0]?.kind, "range");
    const cut = answer.value.groups[0]?.masses ?? [];
    for (const second of [0.3, 1, 1.6]) assert.ok(Math.abs(place(plain, 0, second) - place(cut, 0, second)) < 1e-9);
    assert.ok(cut.every((mass) => mass.phase !== 2 && span(mass) > 0));
  });

  test("a friction that nobody states holds, and is named", (): void => {
    const own = region(0, 0, 0.3);
    const answer = move({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0.1, 1), phases: [phase(0, 0, 1, 72, [{ ...own, at: { ...own.at, friction: null } }])],
    });
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ kind }) => kind), ["missing"]);
  });

  test("a wish outside the time of its group is named and counts at the nearest second", (): void => {
    const answer = move({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 72, [region(0, 0, 0.3)])], end: null, start: rest(0, 1),
      wishes: [wish(5, [1, 0, 0, 0.1])],
    });
    assert.equal(refuseStaged(answer)[0]?.kind, "range");
    const [only] = answer.value.groups;
    assert.ok(only && (only.missed[0] ?? 1) < 1e-3 && Math.abs(place(only.masses, 0, 1) - 0.1) < 1e-3);
  });

  test("a rest is shared by all contacts, whatever their number and the weight", (): void => {
    for (const count of [1, 2, 4, 6]) for (const mass of [0.02, 70, 500, 20000]) {
      const contacts = Array.from({ length: count }, (_, index) => {
        const [out, angle] = [count > 1 ? 0.4 : 0, (2 * Math.PI * index) / count];
        return pad(index, [out * Math.cos(angle), 0, out * Math.sin(angle)], [0.05, 0.05]);
      });
      const { masses } = alone({ bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1), phases: [phase(0, 0, 1, mass, contacts)] });
      balance(masses);
      for (const one of masses) for (let index: number = 0; index < count; ++index)
        assert.ok(Math.abs(held(one, index, 1) - (mass * 9.81) / count) < 1e-3 * mass * 9.81);
    }
  });

  test("a forward cycle over points passes from one to the next at the speed of its law", (): void => {
    const height: number = 0.9;
    for (const [step, seconds] of [[0.3, 0.7], [0.6, 0.5], [0.75, 0.35]] as const) {
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], end: null,
        phases: [phase(0, 0, seconds, 72, [point(0, 0, 0, { x: 0, y: 1, z: 0 })]), phase(1, seconds, 2 * seconds, 72, [point(1, step, 0, { x: 0, y: 1, z: 0 })])],
        start: { centre: { x: -step / 2, y: height, z: 0 }, velocity: { x: step / seconds, y: 0, z: 0 }, turning: null, acceleration: null },
        repeats: { shift: { x: 2 * step, y: 0, z: 0 }, turn: 0 },
      });
      const rate: number = Math.sqrt(9.81 / height);
      const law: number = ((step / 2) * rate) / Math.tanh((rate * seconds) / 2);
      const before = pick(masses, 0, true);
      assert.ok(Math.abs(pace(before, 0, span(before)) - law) < 1e-7);
      assert.ok(Math.abs(pace(pick(masses, 1, false), 0, 0) - law) < 1e-7);
    }
  });

  test("both forms find the same movement where both apply", (): void => {
    const [left, right] = [region(0, -0.2, 0.08), region(1, 0.2, 0.08)];
    const asked: AutoMovieKinematicsMassMovement.IGroup = {
      bodies: Int32Array.of(0), wishes: [], start: rest(-0.2, 1), end: rest(0.2, 1),
      phases: [phase(0, 0, 0.9, 72, [left]), phase(1, 0.9, 1.2, 72, [left, right]), phase(2, 1.2, 2.1, 72, [right])],
    };
    const [pressed, whole] = [alone(asked).masses, alone({ ...asked, phases: asked.phases.map((one) => general(one)) }).masses];
    balance(pressed);
    balance(whole);
    // The pieces of each form leave 3 millimetres to a finer cut.
    for (const second of [0.3, 0.7, 1.05, 1.4, 1.8]) assert.ok(Math.abs(place(pressed, 0, second) - place(whole, 0, second)) < 6e-3);
  });

  test("a mass that joins or leaves keeps the momentum of all", (): void => {
    const fall = { x: 0, y: -9.81, z: 0 };
    for (const part of [0.01, 0.3, 1]) {
      const joined = { mass: 10 * part, centre: { x: 0.2, y: 3, z: 0.1 }, velocity: { x: -1, y: 0.5, z: 2 }, acceleration: fall, turning: still };
      const left = { mass: -10 * part, centre: { x: 0.5, y: 2.5, z: 0.2 }, velocity: { x: 1, y: -2, z: 0 }, acceleration: fall, turning: still };
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], end: null,
        phases: [phase(0, 0, 0.3, 10, []), { ...phase(1, 0.3, 0.6, 10 + 10 * part, []), joins: [joined] }, { ...phase(2, 0.6, 0.9, 10, []), joins: [left] }],
        start: { centre: { x: 0, y: 3, z: 0 }, velocity: { x: 1, y: 2, z: 0 }, turning: still, acceleration: null },
      });
      for (const [index, { mass, centre, velocity }] of [joined, left].entries()) {
        const [before, after] = [pick(masses, index, true), pick(masses, index + 1, false)];
        for (const [axis, name] of (["x", "y", "z"] as const).entries()) {
          assert.ok(Math.abs(before.mass * pace(before, axis, span(before)) + mass * velocity[name] - after.mass * pace(after, axis, 0)) < 1e-8);
          assert.ok(Math.abs(before.mass * at(before, axis, span(before)) + mass * centre[name] - after.mass * at(after, axis, 0)) < 1e-8);
        }
      }
    }
  });

  test("what the parts turn against each other is borne once, in both forms", (): void => {
    // The angular momentum 20 t - 5 t^2 about Z asks the contacts for the moment 20 - 10 t about the centre.
    const inner: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, -5, 0) };
    const asked: AutoMovieKinematicsMassMovement.IPhase = { ...phase(0, 0, 2, 50, [region(0, 0, 0.2)]), inner };
    for (const own of [asked, general(asked)]) {
      const { masses, untested } = alone({ bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1), phases: [own] });
      assert.ok(untested.every(({ part }) => part !== "inner"));
      for (const mass of masses) for (const seconds of [0, span(mass) / 2, span(mass)]) {
        const [x = 0, , z = 0] = gather(mass, seconds).moment;
        // A place of the load that errs by a millimetre changes the moment by 0.49 newton metres.
        assert.ok(Math.abs(x) < 0.5 && Math.abs(z - (20 - 10 * (mass.interval.start + seconds))) < 0.5);
      }
    }
  });

  test("a thing on a known way loads the contacts as by its own weight and push", (): void => {
    const [own, far, high] = [50, 0.2, 1.3];
    for (const part of [0.01, 0.3, 1]) {
      const thing: number = own * part;
      const carry = (push: number): readonly IAutoMovieResolvedMass[] => alone({
        bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1),
        phases: [{ ...phase(0, 0, 1, own, [region(0, 0, 0.5)]), applied: [{
          statement: 1, force: constant(1, [-thing * push, -thing * 9.81, 0]), moment: null,
          at: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(far, 0, push / 2, 0, high, 0, 0, 0, 0, 0, 0, 0) },
        }] }],
      }).masses;
      const pressed = (mass: IAutoMovieResolvedMass, seconds: number): number => at({ ...mass, centre: mass.loads[0]?.point ?? new Float64Array(18) }, 0, seconds);
      for (const mass of carry(0.4)) for (const seconds of [0, span(mass) / 2, span(mass)]) {
        const away: number = far + 0.2 * (mass.interval.start + seconds) ** 2;
        assert.ok(Math.abs(pressed(mass, seconds) - (thing * (9.81 * away - 0.4 * high)) / ((own + thing) * 9.81)) < 1e-3);
      }
      // At rest it is the same as a part of the mass.
      const common: AutoMovieKinematicsMassMovement.IState = rest((thing * far) / (own + thing), (own + thing * high) / (own + thing));
      const { masses } = alone({ bodies: Int32Array.of(0), wishes: [], start: common, end: common, phases: [phase(0, 0, 1, own + thing, [region(0, 0, 0.5)])] });
      assert.ok(Math.abs(pressed(pick(masses, 0, false), 0) - pressed(pick(carry(0), 0, false), 0)) < 1e-6);
    }
  });

  test("drawn ways over steps and slopes and beside a wall stay on their contacts at every second", (): void => {
    for (let seed: number = 1; seed <= 24; ++seed) {
      const next = prepareDraw(seed);
      for (let skip: number = 0; skip < 5; ++skip) next();
      const size: number = [0.1, 1, 8][seed % 3]!;
      const time: number = Math.sqrt(size);
      const wall: AutoMovieKinematicsMassMovement.IContact = {
        at: {
          ...region(100, 0, 0).at, normal: { x: 0, y: 0, z: -1 },
          corners: [[0, 1], [1, 1], [1, 1.3], [0, 1.3]].map(([along = 0, high = 0]) => ({ x: along * size, y: high * size, z: 0.4 * size })),
        },
        moves: null,
      };
      let [x, y] = [0, 0];
      const places = Array.from({ length: 1 + Math.floor(5 * next()) }, (_, index): readonly [number, number, number] => {
        if (index) [x, y] = [x + (0.15 + 0.2 * next()) * size, y + 0.3 * (next() - 0.5) * size];
        return [x, y, (index % 2 ? -0.08 : 0.08) * size];
      });
      const sites = places.map((own, index) => {
        const [a, b] = [0.4 * (next() - 0.5), 0.4 * (next() - 0.5)];
        const length: number = Math.hypot(a, 1, b);
        return pad(index, own, [0.1 * size, 0.05 * size], { x: a / length, y: 1 / length, z: b / length });
      });
      const phases: AutoMovieKinematicsMassMovement.IPhase[] = [];
      const add = (seconds: number, contacts: readonly AutoMovieKinematicsMassMovement.IContact[]): void => {
        const start: number = phases[phases.length - 1]?.interval.end ?? 0;
        phases.push(phase(phases.length, start, start + seconds * time, 70 * size ** 3, seed % 2 ? [...contacts, wall] : contacts));
      };
      for (const [index, site] of sites.entries()) {
        add(index && index < sites.length - 1 ? 0.7 : 0.9, [site]);
        const after = sites[index + 1];
        if (after) add(0.3, [site, after]);
      }
      const over = (own: readonly [number, number, number] | undefined): AutoMovieKinematicsMassMovement.IState => {
        assert.ok(own);
        return { centre: { x: own[0], y: own[1] + size, z: own[2] }, velocity: still, turning: null, acceleration: null };
      };
      const [only] = acceptStaged(AutoMovieKinematicsMassMovement.move({
        gravity, holds: [], tolerance: 1e-3 * size,
        groups: [{ bodies: Int32Array.of(0), wishes: [], phases, start: over(places[0]), end: over(places[places.length - 1]) }],
      })).groups;
      assert.ok(only);
      balance(only.masses, size);
      for (const mass of only.masses) for (const part of [0.1, 0.5, 0.9]) {
        const seconds: number = part * span(mass);
        const { force, moment } = gather(mass, seconds);
        const [fx = 0, fy = 0, fz = 0] = force.map((one) => one / mass.mass);
        const [mx = 0, my = 0, mz = 0] = moment;
        const { reserve } = acceptStaged(AutoMovieKinematicsMassSupport.measure({
          mass: mass.mass, gravity, centre: { x: at(mass, 0, seconds), y: at(mass, 1, seconds), z: at(mass, 2, seconds) },
          acceleration: { x: fx, y: fy - 9.81, z: fz }, turning: { x: mx, y: my, z: mz }, force: still, moment: still,
          contacts: phases[mass.phase]!.contacts.map(({ at: placed }) => placed), tolerance: 1e-3 * size, loads: false,
        }));
        assert.ok(reserve >= -2e-3 * size, `seed ${seed}, phase ${mass.phase}: ${reserve}`);
      }
    }
  });

  test("no movement that keeps the same contacts and ends is easier", (): void => {
    const [left, right] = [region(0, -0.2, 0.08), region(1, 0.2, 0.08)];
    const ask = (wishes: AutoMovieKinematicsMassMovement.IGroup["wishes"]): readonly IAutoMovieResolvedMass[] => alone({
      bodies: Int32Array.of(0), wishes, start: rest(-0.2, 1), end: rest(0.2, 1),
      phases: [phase(0, 0, 0.9, 72, [left]), phase(1, 0.9, 1.2, 72, [left, right]), phase(2, 1.2, 2.1, 72, [right])],
    }).masses;
    const least = ask([]);
    const next = prepareDraw(7);
    let harder: number = 0;
    for (let index: number = 0; index < 40; ++index) {
      const second: number = 0.2 + 1.7 * next();
      const [x, z] = [place(least, 0, second) + 0.06 * (next() - 0.5), 0.06 * (next() - 0.5)];
      // A wish adds a knot, and with it freedom. One that leaves every direction free gives the same pieces.
      const [free, other] = [wish(second), wish(second, [1, 0, 0, x], [0, 0, 1, z])].map((one) => effort(ask([one])));
      assert.ok(free !== undefined && other !== undefined && other >= 0.99 * free);
      if (other > 1.01 * free) ++harder;
    }
    assert.ok(harder > 0);
  });

  test("a long way is joined of a start, one repeated pass and a stop", (): void => {
    const [step, seconds, height, last] = [0.6, 0.55, 0.9, 11];
    const begin = (number: number): number => (number ? 0.8 + (number - 1) * seconds : 0);
    const cut = (from: number, to: number): readonly AutoMovieKinematicsMassMovement.IPhase[] => Array.from({ length: to - from }, (_, index) => {
      const number: number = from + index;
      return phase(number, begin(number), number === last ? begin(number) + 0.8 : begin(number + 1), 72, [region(number, number * step, 0.1)]);
    });
    const solve = (phases: readonly AutoMovieKinematicsMassMovement.IPhase[], start: AutoMovieKinematicsMassMovement.IState, end: AutoMovieKinematicsMassMovement.IState): readonly IAutoMovieResolvedMass[] =>
      alone({ bodies: Int32Array.of(0), wishes: [], phases, start, end }).masses;
    const pass = alone({
      bodies: Int32Array.of(0), wishes: [], end: null, repeats: { shift: { x: 2 * step, y: 0, z: 0 }, turn: 0 },
      phases: [phase(0, 0, seconds, 72, [region(0, 0, 0.1)]), phase(1, seconds, 2 * seconds, 72, [region(1, step, 0.1)])],
      start: { centre: { x: -step / 2, y: height, z: 0 }, velocity: { x: step / seconds, y: 0, z: 0 }, turning: null, acceleration: null },
    }).masses;
    const state = (mass: IAutoMovieResolvedMass, second: number, shift: number): AutoMovieKinematicsMassMovement.IState => ({
      centre: { x: at(mass, 0, second) + shift, y: height, z: 0 }, velocity: { x: pace(mass, 0, second), y: 0, z: 0 },
      turning: null, acceleration: { x: pace(mass, 0, second, true), y: 0, z: 0 },
    });
    const [ended, begun] = [pick(pass, 1, true), pick(pass, 0, false)];
    const whole = solve(cut(0, last + 1), rest(0, height), rest(last * step, height));
    const start = solve(cut(0, 3), rest(0, height), state(ended, span(ended), step));
    const stop = solve(cut(8, last + 1), state(begun, 0, 8 * step), rest(last * step, height));
    for (const masses of [start, pass, stop]) balance(masses);
    // Behind five time constants of the mass a start is forgotten up to a hundredth of its size.
    for (const second of [0.4, 0.8, 1.2, 1.6]) assert.ok(Math.abs(place(start, 0, second) - place(whole, 0, second)) < 3e-3);
    for (const second of [0.1, 0.3, 0.5]) assert.ok(Math.abs(place(pass, 0, second) + 5 * step - place(whole, 0, begin(5) + second)) < 3e-3);
    for (const second of [0.3, 0.9, 1.5, 2.2]) assert.ok(Math.abs(place(stop, 0, begin(8) + second) - place(whole, 0, begin(8) + second)) < 3e-3);
  });

  test("four steps of two sites go from rest to rest", (): void => {
    // Places along X of the sites in the order in which they are set down, one side after the other.
    const sites = [0, 0, 0.6, 1.2, 1.8, 2.4].map((x, index) => pad(index, [x, 0, [0.1, -0.1, -0.1, 0.1, -0.1, 0.1][index]!], [0.12, 0.045]));
    const plan: readonly (readonly [seconds: number, ...sites: number[]])[] =
      [[0.8, 0, 1], [0.4, 0], [0.15, 0, 2], [0.4, 2], [0.15, 2, 3], [0.4, 3], [0.15, 3, 4], [0.4, 4], [1, 4, 5]];
    let second: number = 0;
    const phases = plan.map(([seconds, ...own], index) => {
      const start: number = second;
      second += seconds;
      return phase(index, start, second, 72, own.map((number) => sites[number]!));
    });
    const { masses, reserves } = alone({ bodies: Int32Array.of(0), wishes: [], phases, start: rest(0, 0.9), end: rest(2.1, 0.9) });
    balance(masses);
    reserves.forEach((reserve) => assert.ok(reserve >= -1e-3));
    for (const [number, site] of [[2, 2], [4, 3], [6, 4], [8, 5]] as const) {
      // A site that bears nothing at that second may be left out of the loads.
      assert.ok(Math.abs(held(pick(masses, number, false), site, 1) || 0) < 1);
      const after = pick(masses, number, true);
      if (number < 8) assert.ok(held(after, site, 1, span(after)) > 0.9 * 72 * 9.81);
    }
    const ended = pick(masses, 8, true);
    assert.ok(Math.abs(at(ended, 0, span(ended)) - 2.1) < 1e-6 && Math.abs(pace(ended, 0, span(ended))) < 1e-6);
    // It leans over the one site that bears it, and goes nowhere back.
    assert.ok(place(masses, 2, 1) > 0 && place(masses, 2, 1.55) < 0);
    for (let index: number = 1; index < 20; ++index) assert.ok(place(masses, 0, 1 + 0.1 * index) > place(masses, 0, 0.9 + 0.1 * index));
  });

  test("two pairs of sites take turns with flights between them", (): void => {
    const [stance, air, far] = [0.25, 0.05, 0.9];
    const pair = (relation: number, x: number, side: number): readonly AutoMovieKinematicsMassMovement.IContact[] =>
      [-1, 1].map((end, index) => pad(relation + index, [x + 0.6 * end, 0, 0.25 * side * end], [0.04, 0.04]));
    const half: number = stance + air;
    const { masses, reserves } = alone({
      bodies: Int32Array.of(0), wishes: [], end: null, repeats: { shift: { x: 2 * far, y: 0, z: 0 }, turn: 0 },
      phases: [phase(0, 0, stance, 500, pair(0, 0, 1)), phase(1, stance, half, 500, []), phase(2, half, half + stance, 500, pair(2, far, -1)), phase(3, half + stance, 2 * half, 500, [])],
      start: { centre: { x: -0.375, y: 1.3, z: 0 }, velocity: { x: far / half, y: 0, z: 0 }, turning: null, acceleration: null },
    });
    balance(masses);
    reserves.forEach((reserve) => assert.ok(reserve >= -1e-3));
    const [first, last] = [pick(masses, 0, false), pick(masses, 3, true)];
    for (const [axis, shift] of [2 * far, 0, 0].entries()) {
      assert.ok(Math.abs(at(last, axis, span(last)) - at(first, axis, 0) - shift) < 1e-6);
      assert.ok(Math.abs(pace(last, axis, span(last)) - pace(first, axis, 0)) < 1e-6);
    }
    // Over one pass the contacts give the weight of the whole time, though they bear for a part of it alone.
    const given: number = masses.reduce((sum, mass) =>
      sum + (span(mass) / 6) * [[0, 1], [0.5, 4], [1, 1]].reduce((own, [part = 0, weight = 0]) => own + weight * gather(mass, part * span(mass)).force[1]!, 0), 0);
    assert.ok(Math.abs(given - 500 * 9.81 * 2 * half) < 1e-3 * given);
  });

  test("two of different size that hold each other turn about one place without leaning", (): void => {
    const [seconds, both, turn] = [0.5, 0.12, 60];
    const rate: number = Math.PI / 3 / seconds;
    const around = (radius: number, degrees: number): readonly [number, number, number] =>
      [radius * Math.cos((degrees * Math.PI) / 180), 0, -radius * Math.sin((degrees * Math.PI) / 180)];
    const turner = (first: number, mass: number, radius: number, height: number, from: number): AutoMovieKinematicsMassMovement.IGroup => {
      // The sites lie as far outside as the lean of an even circle asks for.
      const out: number = radius * (1 + (rate * rate * height) / 9.81);
      const [before, after] = [-30, 30].map((degrees, index) => pad(first + index, around(out, from + degrees), [0.17 * out, 0.17 * out]));
      const [x, , z] = around(radius, from);
      assert.ok(before && after);
      return {
        bodies: Int32Array.of(first), wishes: [], end: null, repeats: { shift: still, turn },
        phases: [phase(0, 0, both, mass, [before, after]), phase(1, both, seconds, mass, [after])],
        start: { centre: { x, y: height, z }, velocity: { x: rate * z, y: 0, z: -rate * x }, turning: null, acceleration: null },
      };
    };
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, groups: [turner(0, 80, 0.5, 0.95, 0), turner(2, 40, 0.4, 0.7, 180)],
      holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: seconds }, at: constant(seconds, [0, 1, 0]), turns: false, most: null }],
    }));
    const [c, s] = [0.5, Math.sqrt(0.75)];
    for (const { masses } of groups) {
      balance(masses);
      const [first, last] = [pick(masses, 0, false), pick(masses, 1, true)];
      const [x, z] = [at(first, 0, 0), at(first, 2, 0)];
      assert.ok(Math.abs(at(last, 0, span(last)) - (c * x + s * z)) < 1e-6 && Math.abs(at(last, 2, span(last)) - (c * z - s * x)) < 1e-6);
      for (const mass of masses) assert.ok([0, 1, 2].every((axis) => Math.abs(held(mass, 9, axis)) < 1));
    }
  });

  test("a load goes over from one that holds it to another while both do", (): void => {
    const [beam, taken, left, end] = [500, 1, 1.5, 2.5];
    const holder = (relation: number, x: number): AutoMovieKinematicsMassMovement.IGroup =>
      ({ bodies: Int32Array.of(relation), wishes: [], start: rest(x, 2), end: rest(x, 2), phases: [phase(0, 0, end, 20000, [region(relation, x, 1.5)])] });
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3,
      groups: [
        { bodies: Int32Array.of(2), wishes: [], start: rest(0, 5), end: rest(0, 5), phases: [phase(0, 0, taken, beam, []), phase(1, taken, left, beam, []), phase(2, left, end, beam, [])] },
        holder(0, -6), holder(1, 6),
      ],
      holds: [
        { relation: 11, a: 0, b: 1, interval: { start: 0, end: left }, at: constant(end, [-2.5, 5, 0]), turns: true, most: null },
        { relation: 12, a: 0, b: 2, interval: { start: taken, end }, at: constant(end, [2.5, 5, 0]), turns: true, most: null },
      ],
    }));
    for (const { masses } of groups) balance(masses);
    const [carried] = groups;
    assert.ok(carried);
    const weight: number = beam * 9.81;
    const [alone1, begun, ended, alone2] = [pick(carried.masses, 0, false), pick(carried.masses, 1, false), pick(carried.masses, 1, true), pick(carried.masses, 2, true)];
    assert.ok(Math.abs(held(alone1, 11, 1) - weight) < 1e-3 * weight && Math.abs(held(alone2, 12, 1, span(alone2)) - weight) < 1e-3 * weight);
    // Neither takes up or lets go a load in one instant.
    assert.ok(Math.abs(held(begun, 12, 1) || 0) < 1e-3 * weight && Math.abs(held(ended, 11, 1, span(ended)) || 0) < 1e-3 * weight);
    assert.ok(Math.abs(held(begun, 11, 1) - weight) < 1e-3 * weight);
  });
});

import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMass,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { countSupportSolvers } from "../internal/test/countSupportSolvers";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";
import { AutoMovieKinematicsMassSupport } from "./AutoMovieKinematicsMassSupport";

type IContact = AutoMovieKinematicsMassMovement.IContact;
type IGroup = AutoMovieKinematicsMassMovement.IGroup;
type IMovement = AutoMovieKinematicsMassMovement.IMovement;
type IPhase = AutoMovieKinematicsMassMovement.IPhase;
type IState = AutoMovieKinematicsMassMovement.IState;
type IAnswer = IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IAnswer, AutoMovieKinematicsMassMovement.IAnswer>;

const FALL: number = 9.81;
const gravity = { x: 0, y: -FALL, z: 0 };
const still = { x: 0, y: 0, z: 0 };

const region = (relation: number, x: number, half: number, y: number = 0, z: number = 0): IContact => ({
  at: {
    relation, normal: { x: 0, y: 1, z: 0 }, friction: 0.6, most: null, share: null, force: null, habit: null, pull: null,
    corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: x + a! * half, y, z: z + b! * half })),
  },
  moves: null,
});
const point = (relation: number, x: number, y: number, normal: IContact["at"]["normal"]): IContact =>
  ({ at: { ...region(relation, 0, 0).at, normal, corners: [{ x, y, z: 0 }] }, moves: null });
const up = { x: 0, y: 1, z: 0 };
const phase = (number: number, start: number, end: number, mass: number, contacts: readonly IContact[]): IPhase =>
  ({ phase: number, interval: { start, end }, mass, contacts, applied: [], inner: null });
const rest = (x: number, y: number, z: number = 0): IState => ({ centre: { x, y, z }, velocity: still });
const constant = (end: number, values: readonly [number, number, number]): IAutoMovieStagedCurve =>
  ({ kind: "place", width: 3, times: Float64Array.of(0, end), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });

/** A wish for places along directions of the world. */
const wish = (second: number, ...along: readonly (readonly [x: number, y: number, z: number, place: number])[]): AutoMovieKinematicsMassMovement.IWish =>
  ({ second, along: along.map(([x, y, z, place]) => ({ direction: { x, y, z }, place })), statement: 7, rank: 1000, weight: 1 });

const move = (...groups: readonly IGroup[]): IAnswer =>
  AutoMovieKinematicsMassMovement.move({ gravity, groups, holds: [], tolerance: 1e-3 });
const alone = (group: IGroup): IMovement => acceptStaged(move(group)).groups[0]!;

const recordAt = (masses: readonly IAutoMovieResolvedMass[], second: number): IAutoMovieResolvedMass =>
  masses.find(({ interval }) => second <= interval.end) ?? masses[masses.length - 1]!;
const read = (masses: readonly IAutoMovieResolvedMass[], second: number, order: 0 | 1 = 0): readonly number[] =>
  evaluateStagedCurve(recordAt(masses, second).centre, second, order);
const near = (value: number | undefined, wanted: number, most: number, what: string): void =>
  assert.ok(Math.abs(value! - wanted) <= most, `${what}: ${value} instead of ${wanted}`);

/** Seconds inside a record. */
const inside = ({ interval: { start, end } }: IAutoMovieResolvedMass, count: number = 9): readonly number[] =>
  Array.from({ length: count }, (_, index) => start + ((index + 0.5) * (end - start)) / count);

/** The load of each record gives what the weight leaves of the change of motion. */
const balance = (masses: readonly IAutoMovieResolvedMass[]): void => {
  for (const { centre, load, mass, ...record } of masses) for (const second of inside({ centre, load, mass, ...record })) {
    const change: readonly number[] = evaluateStagedCurve(centre, second, 2);
    const force: readonly number[] = load ? evaluateStagedCurve(load.force, second) : [0, 0, 0];
    [0, FALL, 0].forEach((weight, axis) => near(force[axis], mass * (change[axis]! + weight), 1e-6 * mass * FALL, `force ${axis} at ${second} s`));
  }
};

/** How far the load lies inside what the contacts of a phase bear, metres. */
const reserveAt = (masses: readonly IAutoMovieResolvedMass[], contacts: readonly IContact[], second: number): number => {
  const { centre, load, mass } = recordAt(masses, second);
  const [x, y, z] = evaluateStagedCurve(centre, second);
  const [fx, fy, fz] = evaluateStagedCurve(load!.force, second);
  const [mx, my, mz] = evaluateStagedCurve(load!.moment, second);
  return acceptStaged(AutoMovieKinematicsMassSupport.measure({
    mass, gravity, centre: { x: x!, y: y!, z: z! }, acceleration: { x: fx! / mass, y: fy! / mass - FALL, z: fz! / mass },
    turning: { x: mx!, y: my!, z: mz! }, force: still, moment: still, contacts: contacts.map(({ at }) => at), tolerance: 1e-3, loads: false,
  })).reserve;
};

/** What is told of a movement that misses something. It is given all the same. */
const missing = (answer: IAnswer): { readonly kind: string; readonly value: unknown; readonly group: IMovement } => {
  const [error] = refuseStaged(answer);
  return { kind: error!.kind, value: error!.value, group: answer.value.groups[0]! };
};

describe("Movement of a common mass", (): void => {
  test.each([8, 16])("a declared flight skips all support planning across %i cold edits", (count) => {
    const cold = countSupportSolvers(() => {
      for (let i = 0; i < count; ++i) {
        const speed = i % 2 ? 2 : -1;
        const { masses } = alone({
          bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 72, [])], end: null, wishes: [],
          start: { centre: { ...still, y: 1 }, velocity: { x: speed, y: 3, z: 0 } },
        });
        assert.equal(masses[0]!.load, null);
        for (const u of [1, 0.25, 0, 0.25]) {
          near(read(masses, u)[0], speed * u, 1e-9, "way");
          near(read(masses, u)[1], 1 + 3 * u - 4.905 * u * u, 1e-9, "height");
        }
      }
    });
    assert.equal(cold.solvers, 0);
    assert.equal(cold.programs, 0);
  });

  test("a flight follows weight alone, at any mass", (): void => {
    for (const mass of [0.2, 72, 20000]) {
      const { masses } = alone({
        bodies: Int32Array.of(0), phases: [phase(0, 1, 1.6, mass, [])], end: null, wishes: [],
        start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 2, y: 3, z: 0 } },
      });
      assert.equal(masses[0]!.load, null);
      for (const u of [0.1, 0.35, 0.6]) {
        near(read(masses, 1 + u)[0], 2 * u, 1e-9, "way");
        near(read(masses, 1 + u)[1], 1 + 3 * u - 4.905 * u * u, 1e-9, "height");
      }
    }
  });

  test("a flight that cannot arrive falls as it does, and is told with what is missing", (): void => {
    const { group, kind, value } = missing(move({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 72, [])], wishes: [],
      start: { centre: { x: 0, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 } }, end: { centre: { x: 1, y: 1, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
    }));
    assert.equal(kind, "missed");
    near(Number(value), 4.905, 1e-6, "miss");
    near(read(group.masses, 1)[1], -3.905, 1e-6, "height");
  });

  test("a mass that rests over one region stays and loads it with its weight", (): void => {
    const calm: IState = rest(0.05, 1);
    const own: IContact = region(3, 0, 0.2);
    const { masses } = alone({ bodies: Int32Array.of(0), phases: [phase(0, 0, 2, 480, [own])], start: calm, end: calm, wishes: [] });
    balance(masses);
    for (const second of [0, 0.7, 1.9]) {
      near(read(masses, second)[0], 0.05, 1e-9, "place");
      near(evaluateStagedCurve(masses[0]!.load!.force, second)[1], 480 * FALL, 1e-6, "weight");
      near(reserveAt(masses, [own], second), 0.15, 1e-6, "reserve");
    }
  });

  test.each([[-1, 0.15], [1, 0.15], [-1, 0.85], [1, 0.85]] as const)(
    "a pressure transfer keeps both declared axes and the entry speed for direction %i and share %s",
    (sign, share) => {
      const pad = (relation: number, x: number, z: number): IContact => {
        const contact = region(relation, sign * x, 0.03);
        return {
          ...contact,
          at: { ...contact.at, corners: contact.at.corners.map((p) => ({ ...p, z: z + 2 * p.z })) },
        };
      };
      const pin = pad(1, -0.1, 0);
      const phases = [
        phase(0, 0, 0.4, 70, [pad(0, 0.1, 0), pin]),
        phase(1, 0.4, 0.85, 70, [pin]),
        phase(2, 0.85, 1.5, 70, [pin, pad(2, 0.1, 0.12)]),
      ];
      const target = (second: number, x: number, z: number, radius: number) => {
        const row = wish(second, [sign, 0, 0, x], [0, 0, 1, z]);
        return {
          ...row,
          along: row.along.map((axis) => ({
            ...axis, within: { least: axis.place - radius, most: axis.place + radius },
          })),
        };
      };
      const span = Math.hypot(0.52, 0.1);
      const off = target(0.4, -0.1, 0, 0.043 * span);
      const land = target(0.85, 0.2 * share - 0.1, 0.12 * share, 0.108 * span);
      const { masses } = alone({
        bodies: Int32Array.of(0), phases, start: rest(0, 0.52), end: null,
        wishes: [off, wish(0.625, [sign, 0, 0, -0.09]), land, wish(1.5, [sign, 0, 0, 0.12], [0, 0, 1, 0.12])],
      });
      balance(masses);
      for (const speed of read(masses, 0, 1)) near(speed, 0, 0.00005, "initial rate");
      for (const [i, { second, along }] of [off, land].entries()) {
        const [x, , z] = read(masses, second);
        for (const { direction, within } of along) {
          const given = x! * direction.x + z! * direction.z;
          assert.ok(given >= within.least && given <= within.most, JSON.stringify({ given, within, second }));
        }
        for (const order of [0, 1] as const)
          evaluateStagedCurve(masses[i]!.centre, second, order).forEach((v, axis) =>
            near(evaluateStagedCurve(masses[i + 1]!.centre, second, order)[axis], v, 1e-9, "continuous transfer"));
      }
      for (const [i, record] of masses.entries())
        for (const second of inside(record, 17))
          assert.ok(reserveAt(masses, phases[i]!.contacts, second) >= -1e-3, String(second));
    },
  );

  test.each([-1, 1])("a wish at a change of load share keeps both pressure limits in direction %i", (sign) => {
    const contacts = [-1, 1].map((side, relation): IContact => {
      const support = region(relation, sign * side * 0.1, 0.06);
      const first = 0.5 - side * 0.25;
      return {
        ...support, at: { ...support.at, share: first },
        load: {
          kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 1),
          coefficients: Float64Array.of(first, 0, 0, 0, 1 - first, 0, 0, 0),
        },
      };
    });
    const { masses } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 60, contacts)],
      start: rest(0, 1), end: null, wishes: [wish(0.5, [sign, 0, 0, 0.04])],
    });
    // A final outgoing hold and a constant second piece express the same
    // pressure law. They must yield the same centre, velocity and reaction.
    const held = contacts.map((contact): IContact => ({
      ...contact,
      load: {
        ...contact.load!, times: Float64Array.of(0, 0.5),
        coefficients: contact.load!.coefficients.slice(0, 4),
        terminal: contact.load!.coefficients.slice(4, 5),
      },
    }));
    const recorded = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 60, held)],
      start: rest(0, 1), end: null, wishes: [wish(0.5, [sign, 0, 0, 0.04])],
    });
    assert.deepEqual(recorded.masses, masses);
    balance(masses);
    const { centre, load } = masses[0]!;
    assert.ok(load && centre.times.includes(0.5));
    const place = new Float64Array(3);
    const force = new Float64Array(3);
    for (const side of ["left", "right"] as const) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(centre, 0.5, side, place);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(load.force, 0.5, side, force);
      assert.ok(force[1]! > 0);
      near(sign * place[0]!, 0.04, 1e-3, `projected wish on the ${side} of the load cut`);
      const pressure = sign * (place[0]! - place[1]! * force[0]! / force[1]!);
      const middle = side === "left" ? -0.05 : 0.05;
      assert.ok(Math.abs(pressure - middle) <= 0.06 + 1e-3, JSON.stringify({ side, pressure }));
    }
  });

  test("a short transfer of prescribed pressure keeps the native load cuts in the mass record", () => {
    const cut = 0.5 - 1e-6;
    const times = Float64Array.of(0, cut, 0.5, 1);
    const contacts = [-1, 1].map((sign, index): IContact => {
      const support = region(index, sign * 0.01, 0.1);
      return {
        ...support, at: { ...support.at, share: 0.5 },
        load: {
          kind: "scalar", width: 1, times,
          coefficients: Float64Array.of(0.5, 0, 0, 0, 0.5, sign * 100000, 0, 0, 0.5 + sign * 0.1, 0, 0, 0),
        },
      };
    });
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], phases: [phase(0, 0, 1, 60, contacts)],
      start: rest(0, 1), end: null,
    });
    assert.equal(masses.length, 1);
    for (const t of times) assert.ok(masses[0]!.centre.times.includes(t), String(t));
    balance(masses);
  });

  test("weight passes from one region to the other, inside both at each change", (): void => {
    const [left, right] = [region(0, -0.3, 0.05), region(1, 0.3, 0.05)];
    const phases: readonly IPhase[] = [phase(0, 0, 1, 72, [left]), phase(1, 1, 1.4, 72, [left, right]), phase(2, 1.4, 2.4, 72, [right])];
    const { masses } = alone({ bodies: Int32Array.of(0), wishes: [], phases, start: rest(-0.3, 1), end: rest(0.3, 1) });
    balance(masses);
    for (const second of inside(masses[1]!)) assert.ok(reserveAt(masses, [left, right], second) >= -1e-3);
    for (const [second, one] of [[1 - 1e-6, left], [1.4 + 1e-6, right]] as const) assert.ok(reserveAt(masses, [one], second) >= 0.02);
    for (const [index, second] of [1, 1.4].entries()) for (const order of [0, 1] as const)
      evaluateStagedCurve(masses[index]!.centre, second, order).forEach((value, axis) =>
        near(evaluateStagedCurve(masses[index + 1]!.centre, second, order)[axis], value, 1e-9, `component ${axis} of order ${order}`));
    near(read(masses, 2.4)[0], 0.3, 1e-6, "end");
  });

  test("a walk goes on over its feet and presses inside them, and never goes back", (): void => {
    const sites: readonly IContact[] = [0, 0, 0.6, 1.2, 1.8, 2.4].map((x, index) => region(index, x, 0.1, 0, [0.1, -0.1, -0.1, 0.1, -0.1, 0.1][index]!));
    const plan: readonly (readonly [seconds: number, ...sites: number[]])[] =
      [[0.8, 0, 1], [0.4, 0], [0.15, 0, 2], [0.4, 2], [0.15, 2, 3], [0.4, 3], [0.15, 3, 4], [0.4, 4], [1, 4, 5]];
    let clock: number = 0;
    const phases: readonly IPhase[] = plan.map(([seconds, ...own], index) => {
      const start: number = clock;
      clock += seconds;
      return phase(index, start, clock, 72, own.map((number) => sites[number]!));
    });
    const { masses } = alone({ bodies: Int32Array.of(0), wishes: [], phases, start: rest(0, 0.9), end: rest(2.1, 0.9) });
    balance(masses);
    for (const { contacts, interval } of phases.slice(1, -1)) {
      const record = recordAt(masses, (interval.start + interval.end) / 2);
      for (const second of inside(record)) {
        assert.ok(reserveAt(masses, contacts, second) >= -1e-3, `the load leaves the feet at ${second} s`);
        assert.ok(read(masses, second, 1)[0]! > 0, `the walk goes back at ${second} s`);
      }
    }
    // Between the feet of its middle steps it stops nowhere, though it slows over each of them.
    for (let second: number = 1.4; second < 2.4; second += 0.05) assert.ok(read(masses, second, 1)[0]! > 0.3);
    near(read(masses, clock)[0], 2.1, 1e-6, "end");
  });

  test("points that take turns are passed as an inverted pendulum does, at any size", (): void => {
    for (const [aside, seconds, height] of [[0.1, 0.5, 0.9], [0.05, 0.3, 0.4], [1, 1.2, 6]] as const) {
      const rate: number = Math.sqrt(FALL / height);
      // At the end it goes on as it began.
      const state: IState = { centre: { x: 0, y: height, z: 0 }, velocity: { x: aside * rate * Math.tanh((rate * seconds) / 2), y: 0, z: 0 } };
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], start: state, end: state,
        phases: [phase(0, 0, seconds, 72, [point(0, aside, 0, up)]), phase(1, seconds, 2 * seconds, 72, [point(1, -aside, 0, up)])],
      });
      for (const part of [0.1, 0.4, 0.8])
        near(read(masses, part * seconds)[0], aside * (1 - Math.cosh(rate * seconds * (part - 0.5)) / Math.cosh((rate * seconds) / 2)), 1e-3 * aside, "place");
    }
  });

  test("a mass that goes on over points passes from one to the next at the speed of its law", (): void => {
    const height: number = 0.9;
    for (const [step, seconds] of [[0.3, 0.7], [0.6, 0.5], [0.75, 0.35]] as const) {
      const rate: number = Math.sqrt(FALL / height);
      const law: number = ((step / 2) * rate) / Math.tanh((rate * seconds) / 2);
      const at = (x: number): IState => ({ centre: { x, y: height, z: 0 }, velocity: { x: law, y: 0, z: 0 } });
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], start: at(-step / 2), end: at(1.5 * step),
        phases: [phase(0, 0, seconds, 72, [point(0, 0, 0, up)]), phase(1, seconds, 2 * seconds, 72, [point(1, step, 0, up)])],
      });
      near(read(masses, seconds)[0], step / 2, 1e-3 * step, "place between the points");
      for (const second of [0, seconds, 2 * seconds]) near(read(masses, second, 1)[0], law, 1e-3 * law, "speed");
    }
  });

  test("a mass that hangs from one point swings", (): void => {
    const length: number = 1.2;
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], end: null, phases: [phase(0, 0, 3, 72, [point(9, 0, 3, null)])], start: rest(0.02, 3 - length),
    });
    for (const second of [0.5, 1.7, 3]) near(read(masses, second)[0], 0.02 * Math.cos(Math.sqrt(FALL / length) * second), 1e-4, "place");
  });

  test("a mass climbs from one step to the next", (): void => {
    const [low, high] = [region(0, -0.2, 0.05), region(1, 0.2, 0.05, 0.17)];
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(-0.2, 1), end: rest(0.2, 1.17),
      phases: [phase(0, 0, 1, 72, [low]), phase(1, 1, 1.4, 72, [low, high]), phase(2, 1.4, 2.4, 72, [high])],
    });
    balance(masses);
    for (let second: number = 0.1; second <= 2.4; second += 0.1)
      for (const axis of [0, 1]) assert.ok(read(masses, second)[axis]! >= read(masses, second - 0.1)[axis]! - 1e-4);
    near(read(masses, 2.4)[0], 0.2, 1e-6, "end");
    near(read(masses, 2.4)[1], 1.17, 1e-6, "height");
  });

  test("a release without a destination does not aim back at a height when the staging ends", (): void => {
    const off: number = 0.6;
    for (const horizon of [1.4, 2.1]) {
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: null,
        phases: [phase(0, 0, off, 72, [region(0, 0, 0.12)]), phase(1, off, horizon, 72, [])],
      });
      const flight = masses[1]!;
      near(evaluateStagedCurve(flight.centre, off, 1)[1], 0, 1e-9, "release speed");
      for (const elapsed of [0.1, 0.2])
        near(read(masses, off + elapsed)[1], 1 - (FALL * elapsed * elapsed) / 2, 1e-9, "unforced descent");
    }
  });

  test("a leap leaves the ground with the speed that brings it to its landing", (): void => {
    const [off, on] = [0.8, 0.8 + 2 * Math.sqrt(0.6 / FALL)];
    const { masses } = alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 0.9), end: rest(1, 0.9),
      phases: [phase(0, 0, off, 72, [region(0, 0, 0.12)]), phase(1, off, on, 72, []), phase(2, on, 2.1, 72, [region(1, 1, 0.12)])],
    });
    balance(masses);
    assert.deepEqual(masses.map(({ load }) => load === null), [false, true, false]);
    for (const second of [off, on]) for (const axis of [0, 1]) {
      const [before, after] = [recordAt(masses, second), recordAt(masses, second + 1e-9)];
      near(evaluateStagedCurve(after.centre, second)[axis], evaluateStagedCurve(before.centre, second)[axis]!, 1e-9, "place");
      near(evaluateStagedCurve(after.centre, second, 1)[axis], evaluateStagedCurve(before.centre, second, 1)[axis]!, 1e-9, "speed");
    }
    near(read(masses, 2.1)[0], 1, 1e-6, "end");
  });

  test("a mass that lands and leaves again sinks once, also where the time between is cut", (): void => {
    const sole: IContact = region(0, 0, 0.12);
    const [on, off, air] = [1.5, 2, 0.5];
    const [whole, cut] = [[on, off], [on, 1.75, off]].map((cuts) => {
      const ends: readonly (readonly [number, boolean])[] = [[on - air, true], [on, false], ...cuts.slice(1).map((end) => [end, true] as const), [off + air, false], [3.5, true]];
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [wish(on, [0, 1, 0, 1]), wish(off, [0, 1, 0, 1])], start: rest(0, 1), end: rest(0, 1),
        phases: ends.map(([end, stands], index) => phase(index, ends[index - 1]?.[0] ?? 0, end, 72, stands ? [sole] : [])),
      });
      balance(masses);
      return masses;
    });
    // An even push turns the speed of the fall about, so it bears the weight and as much again. A contact bears
    // nothing at the seconds at which it begins and ends, so beside them the mass lies lower than that, but nowhere deeper.
    const speed: number = (FALL * air) / 2;
    const even = (u: number): number => 1 - speed * u + (speed / (off - on)) * u * u;
    near(read(whole!, on + 0.25)[1], even(0.25), 1e-3, "deepest height");
    for (const u of [0.05, 0.1, 0.25, 0.4, 0.45]) {
      const height: number = read(whole!, on + u)[1]!;
      near(read(cut!, on + u)[1], height, 1e-3, `height ${u} s behind the landing with a cut`);
      assert.ok(height <= even(u) + 1e-3 && height >= even(0.25) - 1e-3, `height ${height} ${u} s behind the landing`);
      if (u !== 0.25) assert.equal(read(whole!, on + u, 1)[1]! > 0, u > 0.25, `way of the mass ${u} s behind the landing`);
    }
  });

  // From 0.42 m at rest to 1.962 m/s at 0.2 s, these two heights
  // give initial accelerations of -4.62 and 12 m/s² on the original cubic.
  test.each([0.52, 0.6308])("running out a push never asks a light contact to pull the mass down (%s m)", (height): void => {
    const sole = region(0, 0, 0.12);
    const { masses } = alone({
      bodies: Int32Array.of(0), start: rest(0, 0.42), end: rest(0, height),
      wishes: [wish(0.2, [0, 1, 0, height]), wish(0.6, [0, 1, 0, height])],
      phases: [phase(0, 0, 0.2, 20, [sole]), phase(1, 0.2, 0.6, 20, []), phase(2, 0.6, 1.5, 20, [sole])],
    });
    balance(masses);
    near(read(masses, 0)[1], 0.42, 1e-9, "start height");
    near(read(masses, 0, 1)[1], 0, 1e-9, "start speed");
    near(read(masses, 0.2)[1], height, 1e-3, "release height");
    near(read(masses, 0.2, 1)[1], 1.962, 0.005, "speed for a flight of 0.4 s");
    const force = masses[0]!.load!.force;
    // Acceleration is linear on every cubic. Include both limits at every knot.
    for (const second of force.times)
      for (const side of ["left", "right"] as const) {
        const value = new Float64Array(3);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, second, side, value, null);
        assert.ok(value[1]! >= -1e-6, `support at ${second} s on the ${side}: ${value[1]} N`);
      }
    // The rising push leaves about 0.07 N because its final 1/4096
    // averages 28.86/8192 m/s² below release. The falling one runs out.
    near(evaluateStagedCurve(force, 0.2)[1], 0, 0.1, "load at release");
    if (height === 0.6308) near(evaluateStagedCurve(force, 0.2)[1], 0, 1e-6, "falling load at release");
  });

  test.each([0.52, 0.6308])("landing from %s m starts at zero load and settles at the specified height", (height): void => {
    const sole = region(0, 0, 0.12);
    const { masses } = alone({
      bodies: Int32Array.of(0), start: rest(0, 0.42), end: rest(0, 0.42),
      wishes: [wish(0.2, [0, 1, 0, height]), wish(0.6, [0, 1, 0, height])],
      phases: [phase(0, 0, 0.2, 20, [sole]), phase(1, 0.2, 0.6, 20, []), phase(2, 0.6, 0.8, 20, [sole])],
    });
    balance(masses);
    assert.equal(masses[1]!.load, null);
    for (const record of [masses[1]!, masses[2]!]) {
      near(evaluateStagedCurve(record.centre, 0.6)[1], height, 1e-3, "landing height");
      near(evaluateStagedCurve(record.centre, 0.6, 1)[1], -1.962, 0.005, "landing speed");
    }
    near(read(masses, 0.8)[1], 0.42, 1e-9, "end height");
    near(read(masses, 0.8, 1)[1], 0, 1e-9, "end speed");
    const force = masses[2]!.load!.force;
    near(evaluateStagedCurve(force, 0.6)[1], 0, 1e-6, "load on touching down");
    for (const second of force.times)
      for (const side of ["left", "right"] as const) {
        const value = new Float64Array(3);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, second, side, value, null);
        assert.ok(value[1]! >= -1e-6, `support at ${second} s on the ${side}: ${value[1]} N`);
      }
  });

  test("the load runs out before a leave and sets in behind a landing, at any size", (): void => {
    for (const size of [0.02, 1, 30]) {
      const time = (seconds: number): number => seconds * Math.sqrt(size);
      const sole: IContact = region(0, 0, 0.12 * size);
      const [down, off, on, end] = [time(0.6), time(0.85), time(1.25), time(2.4)];
      const { masses } = acceptStaged(AutoMovieKinematicsMassMovement.move({
        gravity, holds: [], tolerance: 1e-3 * size,
        groups: [{
          bodies: Int32Array.of(0), start: rest(0, size), end: rest(0, size),
          wishes: [wish(down, [0, 1, 0, 0.85 * size]), wish(off, [0, 1, 0, size]), wish(on, [0, 1, 0, size])],
          phases: [phase(0, 0, off, 72 * size ** 3, [sole]), phase(1, off, on, 72 * size ** 3, []), phase(2, on, end, 72 * size ** 3, [sole])],
        }],
      })).groups[0]!;
      balance(masses);
      near(read(masses, down)[1]! / size, 0.85, 1e-3, "crouch");
      near(read(masses, off)[1]! / size, 1, 1e-3, "leave");
      // The flight takes 0.4 seconds from one height back to it, and both are met within a thousandth of the size.
      near(read(masses, off, 1)[1]! / Math.sqrt(size), (FALL * 0.4) / 2, 2e-3 / 0.4, "speed of the leave");
      const push = (from: number, to: number): readonly number[] => Array.from({ length: 200 }, (_, index) => {
        const second: number = from + ((index + 0.5) * (to - from)) / 200;
        return evaluateStagedCurve(recordAt(masses, second).load!.force, second)[1]!;
      });
      for (const [edge, record, loads] of [
        [off, recordAt(masses, off - time(1e-3)), push(down, off)],
        [on, recordAt(masses, on + time(1e-3)), push(on, end)],
      ] as const) {
        const most: number = Math.max(...loads);
        const least: number = evaluateStagedCurve(record.load!.force, edge)[1]!;
        assert.ok(Math.abs(least) <= most / 4, `load ${least} at ${edge} s of ${most} for size ${size}`);
        // A jump would press beyond what it leads to, and the joints would have to follow it at once. At the crouch the wish itself changes the push.
        for (const second of record.load!.force.times.slice(1, -1).filter((one) => one > down + time(1e-6))) {
          const [before, after] = (["left", "right"] as const).map((side): number => {
            const force = new Float64Array(3);
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(record.load!.force, second, side, force, null);
            return force[1]!;
          });
          near(after, before!, 1e-9 * most, `load at the knot at ${second} s for size ${size}`);
        }
      }
    }
  });

  test("one movement serves every size and both directions", (): void => {
    const walk = (size: number, way: 1 | -1): IGroup => {
      const [time, mass] = [Math.sqrt(size), 70 * size ** 3];
      const [left, right] = [region(0, 0, 0.08 * size), region(1, 0.4 * way * size, 0.08 * size)];
      return {
        bodies: Int32Array.of(0), wishes: [], start: rest(0, size), end: rest(0.4 * way * size, size),
        phases: [phase(0, 0, 0.8 * time, mass, [left]), phase(1, 0.8 * time, time, mass, [left, right]), phase(2, time, 1.9 * time, mass, [right])],
      };
    };
    const solve = (size: number, way: 1 | -1): readonly IAutoMovieResolvedMass[] =>
      acceptStaged(AutoMovieKinematicsMassMovement.move({ gravity, groups: [walk(size, way)], holds: [], tolerance: 1e-3 * size })).groups[0]!.masses;
    const one = solve(1, 1);
    for (const [size, way] of [[1, -1], [0.02, 1], [4, 1], [30, -1]] as const) {
      const other = solve(size, way);
      for (const second of [0.3, 0.9, 1.4]) near((way * read(other, second * Math.sqrt(size))[0]!) / size, read(one, second)[0]!, 1e-6, `size ${size}`);
    }
  });

  test.each([
    ["alone", false, false],
    ["with the turning of its swinging leg", true, false],
    ["within the reach of its legs", false, true],
    ["within reach and with that turning", true, true],
  ] as const)("a stance that steps behind one foot and returns is borne alike on either side, %s", (_name, turns, reaching): void => {
    const height = 0.86;
    const play = (way: 1 | -1) => {
      // Up and down again over a swing. A mirror turns the parts of an axial vector along its plane.
      const swing = (start: number, end: number, forth: number): IAutoMovieStagedCurve => {
        const half = (end - start) / 2;
        const most = [1.5 * forth, 0.2 * way * forth, 0.6 * way * forth];
        return {
          kind: "place", width: 3, times: Float64Array.of(start, start + half, end),
          coefficients: Float64Array.from([1, -1].flatMap((rise) => most.flatMap((value) =>
            [rise > 0 ? 0 : value, 0, (3 * rise * value) / half ** 2, (-2 * rise * value) / half ** 3]))),
        };
      };
      const chain = (branch: number, end: number, x: number, y: number, z: number): AutoMovieKinematicsMassMovement.IReach =>
        ({ branch, middle: { ...constant(1, [way * x, y, z]), times: Float64Array.of(0, end) }, span: 0.8, fixed: true });
      const reach = (...reaches: readonly AutoMovieKinematicsMassMovement.IReach[]): Pick<IPhase, "reaches"> => reaching ? { reaches } : {};
      const patch = (relation: number, x: number, z: number, half: number): IContact => {
        const { at } = region(relation, 0, 0);
        return { moves: null, at: { ...at, corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: way * x + a! * half, y: 0, z: z + b! * 0.0192 })) } };
      };
      const foot = (first: number, x: number, z: number): readonly IContact[] =>
        [patch(first, x, z - 0.0385, 0.024), patch(first + 1, x, z + 0.1346, 0.0385)];
      const front = foot(0, 0.0865, 0);
      const home = foot(2, -0.0865, 0);
      const behind = foot(4, 0.0735, -0.3).slice(1);
      const phases: readonly IPhase[] = [
        { ...phase(0, 0, 0.2, 60, [...front, ...home]), ...reach(chain(1, 3, 0, 0.08, 0), chain(2, 3, 0, 0.08, 0)), inner: turns ? swing(0, 0.2, 0.3) : null },
        { ...phase(1, 0.2, 0.6, 60, front), ...reach(chain(1, 3, 0, 0.08, 0)), inner: turns ? swing(0.2, 0.6, 1) : null },
        { ...phase(2, 0.6, 1.9, 60, [...front, ...behind]), ...reach(chain(1, 3, 0, 0.08, 0), chain(2, 3, 0.13, 0.12, -0.18)), inner: turns ? swing(0.6, 1.9, 0.8) : null },
        { ...phase(3, 1.9, 2.3, 60, front), ...reach(chain(1, 3, 0, 0.08, 0)), inner: turns ? swing(1.9, 2.3, -1) : null },
        { ...phase(4, 2.3, 2.6, 60, [...front, ...home]), ...reach(chain(1, 3, 0, 0.08, 0), chain(2, 3, 0, 0.08, 0)) },
      ];
      const over = (second: number, y: number) => wish(second, [1, 0, 0, 0], [0, 1, 0, y], [0, 0, 1, 0]);
      const { masses } = acceptStaged(move({
        bodies: Int32Array.of(0), phases, start: rest(0, height), end: null,
        // A step asks for a pose as the foot arrives, without knowing what bears it there.
        wishes: [over(0.6, height), over(1.1, height - 0.14), over(1.4, height - 0.14), over(1.9, height), over(2.3, height), over(2.6, height)],
      })).groups[0]!;
      return { masses, phases };
    };
    const [one, other] = [play(1), play(-1)];
    for (const { masses, phases } of [one, other]) {
      balance(masses);
      for (const [index, record] of masses.entries())
        for (const second of [...record.centre.times, ...inside(record)])
          assert.ok(
            reserveAt([record], phases[index]!.contacts, second) >= -1e-3,
            `the load leaves phase ${index} at ${second} s by ${reserveAt([record], phases[index]!.contacts, second)}`,
          );
    }
    for (const record of one.masses) for (const second of inside(record)) {
      const [x, y, z] = read([record], second);
      const mirrored = read(other.masses, second);
      // A hundredth of the distance to which the load is solved.
      near(-mirrored[0]!, x!, 1e-5, `sideways at ${second} s`);
      near(mirrored[1], y!, 1e-5, `height at ${second} s`);
      near(mirrored[2], z!, 1e-5, `forward at ${second} s`);
    }
  });

  test("a mass stays where contacts are pressed by habit until a wish needs more", (): void => {
    const own: IContact = region(0, 0, 0.1);
    const habit = [{ x: -0.02, y: 0, z: -0.02 }, { x: 0.02, y: 0, z: -0.02 }, { x: 0.02, y: 0, z: 0.02 }, { x: -0.02, y: 0, z: 0.02 }];
    const ask = (wishes: IGroup["wishes"]): IMovement => alone({
      bodies: Int32Array.of(0), end: null, start: rest(0, 1), wishes, phases: [phase(0, 0, 3, 72, [{ ...own, at: { ...own.at, habit } }])],
    });
    near(read(ask([]).masses, 3)[0], 0, 0.02, "place without a wish");
    for (const x of [0.015, 0.08]) {
      const { held, masses, missed } = ask([wish(3, [1, 0, 0, x])]);
      assert.ok(missed[0]! <= 1e-3);
      assert.deepEqual([...held[0]!], []);
      near(read(masses, 3)[0], x, 1e-3, "place with a wish");
    }
  });

  test("a base that stands is kept, and one that leaves its contacts is corrected", (): void => {
    // Out by the reach and back over 4 seconds, with rests at both ends and in the middle.
    const sway = (reach: number): IAutoMovieStagedCurve => ({
      kind: "place", width: 3, times: Float64Array.of(0, 2, 4),
      coefficients: Float64Array.of(
        0, 0, (3 * reach) / 4, -reach / 4, 1, 0, 0, 0, 0, 0, 0, 0,
        reach, 0, (-3 * reach) / 4, reach / 4, 1, 0, 0, 0, 0, 0, 0, 0,
      ),
    });
    const follow = (reach: number): IMovement => alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1), base: sway(reach), phases: [phase(0, 0, 4, 72, [region(0, 0, 0.1)])],
    });
    const [kept, moved] = [follow(0.05), follow(0.15)];
    for (const [second, part] of [[1, 0.5], [2, 1], [3, 0.5]] as const) near(read(kept.masses, second)[0], 0.05 * part, 1e-6, "base");
    assert.ok(read(moved.masses, 2)[0]! <= 0.1 + 1e-3 && read(moved.masses, 2)[0]! > 0.05);
    near(read(moved.masses, 4)[0], 0, 1e-9, "end");
  });

  test("a sled is slowed by its friction in motion alone, whatever its weight", (): void => {
    for (const mass of [0.5, 72, 20000]) {
      const contact: IContact = { ...region(0, 0, 5), slides: [{ interval: { start: 0, end: 1 }, friction: 0.2, against: constant(1, [-1, 0, 0]) }] };
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], end: null, phases: [phase(0, 0, 1, mass, [contact])], start: { ...rest(0, 1), velocity: { x: 2, y: 0, z: 0 } },
      });
      for (const second of [0.25, 0.5, 1]) near(read(masses, second)[0], 2 * second - 0.981 * second ** 2, 1e-6, "place");
      near(evaluateStagedCurve(masses[0]!.load!.force, 0.5)[0], -0.2 * mass * FALL, 1e-3 * mass * FALL, "friction");
      balance(masses);
    }
  });

  /** A contact on an axle along X that passes on up to so many newtons, over one second. */
  const axle = (most: number | null): IContact => {
    const bound = (value: number): IAutoMovieStagedCurve => ({ kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(value, 0, 0, 0) });
    return { ...region(0, 0, 1), passes: { along: constant(1, [1, 0, 0]), least: most === null ? null : bound(-most), most: most === null ? null : bound(most) } };
  };
  const pushed = (contact: IContact, push: readonly [number, number, number], end: IState | null): IGroup => ({
    bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end,
    phases: [{ ...phase(0, 0, 1, 72, [contact]), applied: [{ statement: 1, force: constant(1, push), moment: null, at: constant(1, [0, 1, 0]) }] }],
  });

  test("a push moves a mass on free wheels as if no ground were there, and one across them is held", (): void => {
    for (const [push, x] of [[[72, 0, 0], 0.5], [[0, 0, 72], 0]] as const) {
      const [endX, , endZ] = read(alone(pushed(axle(0), push, null)).masses, 1);
      near(endX, x, 1e-6, "along");
      near(endZ, 0, 1e-6, "across");
    }
  });

  test("an axle of unknown strength holds, and is named with the force that it was taken to pass on", (): void => {
    const answer = move(pushed(axle(null), [72, 0, 0], rest(0, 1)));
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ kind, segments }) => [kind, segments]), [["missing", ["phases", 0]]]);
    near(Number(answer.warnings![0]!.value), 72, 1, "force");
    const quiet = move(pushed(axle(null), [0, 0, 0], rest(0, 1)));
    assert.ok(quiet.success && !quiet.warnings?.length);
  });

  test("a level force at a height is held by the contacts, with no moment about the centre but its own", (): void => {
    const group: IGroup = pushed(region(0, 0, 0.3), [30, 0, 0], rest(0, 1));
    const { force, moment } = alone(group).masses[0]!.load!;
    const own = group.phases[0]!;
    const higher = alone({ ...group, phases: [{ ...own, applied: own.applied.map((one) => ({ ...one, at: constant(1, [0, 1.4, 0]) })) }] }).masses[0]!;
    near(evaluateStagedCurve(force, 0)[0], -30, 72 * FALL * 0.1, "force");
    assert.ok(Math.abs(evaluateStagedCurve(moment, 0)[2]!) < 1e-6);
    // The force that acts 0.4 metres above the centre turns by -12 newton metres about it, and the contacts give the rest.
    near(evaluateStagedCurve(higher.load!.moment, 0)[2], 12, 30 * 0.02, "moment");
  });

  test("a mass rides on a contact that moves, and on one that turns", (): void => {
    const [seconds, way, turn] = [2, 0.4, 0.2];
    const smooth = (size: number): readonly number[] => [0, 0, (3 * size) / seconds ** 2, (-2 * size) / seconds ** 3];
    const none: readonly number[] = [0, 0, 0, 0];
    const times: Float64Array = Float64Array.of(0, seconds);
    const ride = (shift: IAutoMovieStagedCurve | null, attitude: IAutoMovieStagedCurve | null, x: number): readonly IAutoMovieResolvedMass[] => alone({
      bodies: Int32Array.of(0), wishes: [], start: rest(x, 1), end: null,
      phases: [phase(0, 0, seconds, 72, [{
        ...region(0, x, 0.1),
        moves: { body: 1, interval: { start: 0, end: seconds }, holder: -1, place: shift, attitude, coordinates: [], still: new Float64Array(0) },
      }])],
    }).masses;
    const moved = ride({ kind: "place", width: 3, times, coefficients: Float64Array.from([...smooth(way), ...none, ...none]) }, null, 0);
    balance(moved);
    near(read(moved, seconds)[0], way, 0.1, "way");
    // The quaternion (0, k, 0, 1) turns by 2 atan(k) about the upright line through the origin.
    const angle: number = 2 * Math.atan(turn);
    const turned = ride(null, { kind: "attitude", width: 4, times, coefficients: Float64Array.from([...none, ...smooth(turn), ...none, 1, 0, 0, 0]) }, 0.5);
    balance(turned);
    near(read(turned, seconds)[0], 0.5 * Math.cos(angle), 0.1, "turned x");
    near(read(turned, seconds)[2], -0.5 * Math.sin(angle), 0.1, "turned z");
  });

  test("a wish that would tip the bodies over is missed, and names what stands against it", (): void => {
    const { held, masses, missed } = alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 4, 72, [region(5, 0, 0.1)])], end: null, start: rest(0, 1), wishes: [wish(4, [1, 0, 0, 0.5])],
    });
    assert.ok(missed[0]! > 0.1);
    assert.deepEqual([...held[0]!], [5]);
    near(read(masses, 4)[0]! + missed[0]!, 0.5, 1e-9, "miss");
  });

  test("a wish aslant is met by height and level movement together, and leaves the rest free", (): void => {
    const [ahead, high]: readonly [number, number] = [0.6, 0.8];
    const ask = (half: number, more: number): IMovement => alone({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 3, 72, [region(0, 0, half)])], end: null, start: rest(0, 1), wishes: [wish(3, [ahead, high, 0, high + more])],
    });
    const wide = ask(0.3, 0.05);
    assert.ok(wide.missed[0]! <= 1e-3 && wide.held[0]!.length === 0);
    // The shortest way from the place at rest goes along the direction itself.
    near(read(wide.masses, 3)[0], 0.05 * ahead, 2e-3, "level");
    near(read(wide.masses, 3)[1], 1 + 0.05 * high, 2e-3, "height");
    // Over a narrow contact the height brings what may not go aside.
    const narrow = ask(0.02, 0.1);
    assert.ok(narrow.missed[0]! <= 1e-3);
    assert.ok(read(narrow.masses, 3)[0]! < 0.03 && read(narrow.masses, 3)[1]! > 1 + (0.1 - ahead * 0.03) / high - 2e-3);
  });

  test("a mass that joins or leaves in the air keeps the momentum of all", (): void => {
    for (const part of [0.01, 0.3, 1]) {
      const joined = { mass: 10 * part, centre: { x: 0.2, y: 3, z: 0.1 }, velocity: { x: -1, y: 0.5, z: 2 } };
      const left = { mass: -10 * part, centre: { x: 0.5, y: 2.5, z: 0.2 }, velocity: { x: 1, y: -2, z: 0 } };
      const { masses } = alone({
        bodies: Int32Array.of(0), wishes: [], end: null, start: { centre: { x: 0, y: 3, z: 0 }, velocity: { x: 1, y: 2, z: 0 } },
        phases: [phase(0, 0, 0.3, 10, []), { ...phase(1, 0.3, 0.6, 10 + 10 * part, []), joins: [joined] }, { ...phase(2, 0.6, 0.9, 10, []), joins: [left] }],
      });
      for (const [index, { mass, centre, velocity }] of [joined, left].entries()) for (const [axis, name] of (["x", "y", "z"] as const).entries()) {
        const [before, after] = [masses[index]!, masses[index + 1]!];
        const second: number = after.interval.start;
        for (const [order, more] of [[0, centre[name]], [1, velocity[name]]] as const)
          near(before.mass * evaluateStagedCurve(before.centre, second, order)[axis]! + mass * more, after.mass * evaluateStagedCurve(after.centre, second, order)[axis]!, 1e-8, name);
      }
    }
  });

  test("a short turn of the parts keeps the mass continuous at both knots", (): void => {
    for (const end of [0.5 + 5e-10, 0.500001, 0.501]) for (const mass of [2, 70]) {
      const duration: number = end - 0.5;
      for (const direction of [-1, 0, 1]) {
        // The derivative of angular momentum is -p u (1-u) about Z for u in [0, 1].
        const p: number = (direction * mass * FALL) / 10;
        const coefficients: Float64Array = new Float64Array(36);
        coefficients[22] = -p / (2 * duration);
        coefficients[23] = p / (3 * duration * duration);
        coefficients[32] = (-p * duration) / 6;
        const inner: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 0.5, end, 1), coefficients };
        const { masses } = alone({
          bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1),
          phases: [{ ...phase(0, 0, 1, mass, [region(0, 0, 0.3)]), inner }],
        });
        assert.equal(masses.length, 1);
        const { phase: id, centre, interval } = masses[0]!;
        assert.equal(id, 0);
        assert.deepEqual(interval, { start: 0, end: 1 });
        // Where the last digit of a place at one metre moves the load by more than the tolerance, both seconds are one.
        const knots: readonly number[] = [0.5, end].filter((second) => centre.times.includes(second));
        assert.equal(knots.length, (12 * Number.EPSILON) / (duration * duration) > 1e-3 * FALL ? 1 : 2, `${duration} s: ${[...centre.times].join()}`);
        for (const second of knots) {
          const [left, right, before, after] = Array.from({ length: 4 }, () => new Float64Array(3));
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(centre, second, "left", left!, before!);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(centre, second, "right", right!, after!);
          for (let i = 0; i < 3; ++i) {
            near(left![i], right![i]!, 1e-12, "place at a load knot");
            near(before![i], after![i]!, 1e-12, "rate at a load knot");
          }
          if (direction === 0) assert.equal(right![0], 0);
          else assert.ok(direction * right![0]! > 0);
        }
      }
    }
  });

  test("what the parts turn against each other is borne once", (): void => {
    // The angular momentum 20 t - 5 t^2 about Z asks the contacts for the moment 20 - 10 t about the centre.
    const inner: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 20, -5, 0) };
    const { masses } = alone({ bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0, 1), phases: [{ ...phase(0, 0, 2, 50, [region(0, 0, 0.2)]), inner }] });
    for (const mass of masses) for (const second of inside(mass)) {
      const [x, , z] = evaluateStagedCurve(mass.load!.moment, second);
      near(x, 0, 1e-6, "moment about X");
      near(z, 20 - 10 * second, 1e-6, "moment about Z");
    }
  });

  test.each([0.0003, 0.00000025])("a leap between transfers fits shear on the recorded spans with a cut %s s from flight", (step) => {
    const inner = (a: number, cut: number, b: number): IAutoMovieStagedCurve => ({
      kind: "place", width: 3, times: Float64Array.of(a, cut, b), coefficients: new Float64Array(24),
    });
    const foot = (x: number) => {
      const one = region(0, x, 0.25);
      return { ...one, at: { ...one.at, friction: 0.8, pull: 0 } };
    };
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3,
      holds: [
        { relation: 1, a: 0, b: 1, interval: { start: 0, end: 0.25 } },
        { relation: 2, a: 0, b: 1, interval: { start: 0.95, end: 1.2 } },
      ],
      groups: [
        {
          bodies: Int32Array.of(0), start: rest(0, 1), end: rest(0.12, 1),
          wishes: [wish(0.4, [0, 1, 0, 1]), wish(0.8, [0, 1, 0, 1])],
          phases: [
            { ...phase(0, 0, 0.4, 20, [foot(0.02)]), inner: inner(0, 0.4 - step, 0.4) },
            phase(1, 0.4, 0.8, 20, []),
            { ...phase(2, 0.8, 1.2, 20, [foot(0.1)]), inner: inner(0.8, 0.8 + step, 1.2) },
          ],
        },
        {
          bodies: Int32Array.of(1), start: rest(0, 1), end: null, wishes: [],
          phases: [
            { ...phase(0, 0, 0.25, 2, []), inner: inner(0, 0.155, 0.25) },
            phase(1, 0.25, 0.95, 2, [region(3, 0, 0.5)]),
            { ...phase(2, 0.95, 1.2, 2, []), inner: inner(0.95, 0.978, 1.2) },
          ],
        },
      ],
    }));
    const masses = groups[0]!.masses;
    for (const t of [0.155, 0.978]) {
      const bearer = recordAt(masses, t);
      assert.ok(bearer.centre.times.includes(t));
      const carried = evaluateStagedCurve(recordAt(groups[1]!.masses, t).load!.force, t);
      const force = evaluateStagedCurve(bearer.load!.force, t);
      const change = evaluateStagedCurve(bearer.centre, t, 2);
      for (const i of [0, 1, 2])
        near(force[i], carried[i]! + 20 * (change[i]! + (i === 1 ? FALL : 0)), 1e-6, "transferred force");
    }
    const [, takeoff, flight, landing] = masses;
    assert.equal(flight!.load, null);
    for (const [record, t, sign] of [[takeoff!, 0.4, -1], [landing!, 0.8, 1]] as const) {
      const { centre, load } = record;
      assert.equal(centre.times.includes(t + sign * step), step === 0.0003);
      assert.ok(Math.hypot(...evaluateStagedCurve(load!.force, t)) < 1e-6, `shear at ${t}`);
      for (const order of [0, 1] as const) {
        const inAir = evaluateStagedCurve(flight!.centre, t, order);
        const onGround = evaluateStagedCurve(centre, t, order);
        for (const i of [0, 1, 2]) near(onGround[i], inAir[i]!, 1e-8, "flight boundary");
      }
      // The reaction is affine on each cubic. Check both one-sided limits
      // and integrate the entire ramp independently of the velocity keys.
      const force = load!.force;
      const impulse = new Float64Array(3);
      for (let n = 1; n < force.times.length; ++n) {
        const begin = force.times[n - 1]!;
        const end = force.times[n]!;
        for (const [second, side] of [[begin, "right"], [end, "left"]] as const) {
          const f = new Float64Array(3);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, second, side, f);
          assert.ok(Math.hypot(f[0]!, f[2]!) <= 0.8 * f[1]! + 1e-6, String(second));
          for (const i of [0, 1, 2]) impulse[i] = impulse[i]! + f[i]! * (end - begin) / 2;
        }
      }
      const { start, end } = record.interval;
      const first = evaluateStagedCurve(centre, start, 1);
      const last = evaluateStagedCurve(centre, end, 1);
      for (const i of [0, 1, 2])
        near(impulse[i], 20 * (last[i]! - first[i]! + (i === 1 ? FALL * (end - start) : 0)), 1e-6, "impulse");
    }
  });

  test.each([0, 440])("the recorded moment includes a carried cubic arm crossed with a varying reaction under %i N of lift", (lift) => {
    // The carried mass moves 0.1 t³ m forward and presses down with
    // 100 t N. Its fourth-degree moment agrees with a fitted cubic at
    // all four load samples but can move the pressure beyond tolerance.
    const interval = { start: 0, end: 1 };
    const base = constant(1, [0, 2, 0]);
    base.coefficients[11] = 0.1;
    const push = constant(1, [0, 100, 0]);
    push.coefficients[5] = -100;
    const tolerance = 1e-4;
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity: { ...still, y: -10 }, tolerance,
      holds: [{ relation: 1, a: 0, b: 1, interval }],
      groups: [
        {
          bodies: Int32Array.of(0), start: rest(0, 1), end: null, wishes: [],
          phases: [{
            ...phase(0, 0, 1, 45, [region(0, 0, 1)]),
            applied: lift ? [{ statement: 2, force: constant(1, [0, lift, 0]), moment: null }] : [],
          }],
        },
        {
          bodies: Int32Array.of(1), start: rest(0, 2), end: null, wishes: [], base,
          phases: [{ ...phase(0, 0, 1, 10, []), applied: [{ statement: 1, force: push, moment: null }] }],
        },
      ],
    }));
    const { centre, load } = groups[0]!.masses[0]!;
    for (const t of [0, 0.125, 0.25, 0.5, 0.75, 0.875, 1]) {
      const [, fy, fz] = evaluateStagedCurve(load!.force, t);
      near(fy, 450 - lift + 100 * t, 1e-9, "combined weight");
      near(fz, 6 * t, 1e-9, "horizontal push");
      const [pitch] = evaluateStagedCurve(load!.moment, t);
      near(pitch, 6 * t - 10 * t ** 4, tolerance * fy!, "carried pitch");
      near(evaluateStagedCurve(centre, t)[2], 0, 1e-12, "unchanged bearer");
    }
  });

  test.each([2e-6, 1e-5])("a carried turn %s s from the bearer's knot needs a common interval", (gap) => {
    const at = 0.5 + gap;
    const interval = { start: 0, end: 1 };
    const answer = AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, holds: [{ relation: 4, a: 0, b: 1, interval }],
      // A larger coordinate needs a longer piece to resolve acceleration.
      groups: [10, 1].map((height, i) => {
        const coefficients = new Float64Array(24);
        if (i) coefficients[13] = 1;
        return {
          bodies: Int32Array.of(i), start: rest(0, height), end: null, wishes: [],
          base: constant(1, [0, height, 0]),
          phases: [{
            ...phase(0, 0, 1, i ? 2 : 10, i ? [] : [region(0, 0, 1)]),
            inner: { kind: "place", width: 3, times: Float64Array.of(0, i ? at : 0.5, 1), coefficients },
          }],
        };
      }),
    });
    const [bearer, child] = answer.value.groups.map(({ masses }) => masses[0]!);
    assert.ok(child!.centre.times.includes(at));
    if (gap === 2e-6) {
      assert.ok(!bearer!.centre.times.includes(at));
      assert.deepEqual(refuseStaged(answer).map(({ kind, value }) => [kind, value]), [["undecided", at]]);
    } else {
      acceptStaged(answer);
      assert.ok(bearer!.centre.times.includes(at));
      const value = new Float64Array(3);
      for (const side of ["left", "right"] as const) {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(bearer!.load!.moment, at, side, value);
        near(value[0], side === "left" ? 0 : 1, 1e-9, "one-sided carried turn");
      }
    }
  });

  test("one that is carried gives its weight to what carries it, and goes with it", (): void => {
    const [walks, seconds] = [0.4, 2];
    const [left, right] = [region(0, 0, 0.3), region(1, walks, 0.3)];
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: seconds } }],
      groups: [
        { bodies: Int32Array.of(0), wishes: [], start: rest(0, 2), end: null, phases: [phase(0, 0, 1, 60, []), phase(1, 1, seconds, 60, [])] },
        { bodies: Int32Array.of(1), wishes: [], start: rest(0, 1), end: rest(walks, 1), phases: [phase(0, 0, 1, 400, [left, right]), phase(1, 1, seconds, 400, [right])] },
      ],
    }));
    const [rider, carrier] = groups;
    balance(rider!.masses);
    for (const second of [0.4, 1.1, 1.8]) {
      near(read(rider!.masses, second)[0], read(carrier!.masses, second)[0]!, 1e-3, "the rider goes along");
      const [own, both] = [rider!, carrier!].map(({ masses }) => evaluateStagedCurve(recordAt(masses, second).load!.force, second));
      const change: number = evaluateStagedCurve(recordAt(carrier!.masses, second).centre, second, 2)[1]!;
      near(both![1], 400 * (FALL + change) + own![1]!, 1e-3 * 460 * FALL, "the load below");
    }
  });

  test("two that lean back on one hold are not brought over their own feet", (): void => {
    const lean = (side: number, relation: number): IGroup => ({
      bodies: Int32Array.of(relation), phases: [phase(0, 0, 2, 72, [region(relation, 0.5 * side, 0.05)])], end: rest(0.7 * side, 1), start: rest(0.7 * side, 1),
      wishes: [wish(1, [1, 0, 0, 0.7 * side])],
    });
    const { groups } = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, groups: [lean(-1, 0), lean(1, 1)], holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: 2 } }],
    }));
    groups.forEach(({ masses, missed }, index) => {
      assert.ok(missed[0]! <= 1e-3);
      near(read(masses, 1)[0], index ? 0.7 : -0.7, 1e-3, "lean");
    });
  });

  test("a hold acts while both are there, and the rest of it is told", (): void => {
    const stand = (relation: number, end: number): IGroup =>
      ({ bodies: Int32Array.of(relation), wishes: [], start: rest(0, 1), end: rest(0, 1), phases: [phase(0, 0, end, 72, [region(relation, 0, 0.1)])] });
    const answer = AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, groups: [stand(0, 1), stand(1, 2)], holds: [{ relation: 9, a: 0, b: 1, interval: { start: 0, end: 2 } }],
    });
    assert.deepEqual(refuseStaged(answer).map(({ kind }) => kind), ["range"]);
    assert.ok(answer.value.groups.every(({ masses }) => masses.length > 0));
  });

  test("a group without a mass has no movement, and the others have theirs", (): void => {
    const stand = (relation: number, mass: number): IGroup =>
      ({ bodies: Int32Array.of(relation), wishes: [wish(1, [1, 0, 0, 0])], start: rest(0, 1), end: null, phases: [phase(0, 0, 1, mass, [region(relation, 0, 0.1)])] });
    const answer = move(stand(0, 0), stand(1, 72));
    assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments]), [["range", ["phases", 0]]]);
    const [empty, whole] = answer.value.groups;
    assert.deepEqual([empty!.masses.length, [...empty!.missed]], [0, [Infinity]]);
    assert.ok(whole!.masses.length > 0 && whole!.missed[0]! < 1e-3);
  });

  test("a phase without a length is named and changes nothing", (): void => {
    const group = (phases: readonly IPhase[]): IGroup => ({ bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0.05, 1), phases });
    const own: IContact = region(0, 0, 0.2);
    const [first, last] = [phase(0, 0, 1, 72, [own]), phase(1, 1, 2, 72, [own])];
    const plain = alone(group([first, last])).masses;
    const answer = move(group([first, phase(2, 1, 1, 72, []), last]));
    assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments]), [["range", ["phases", 1]]]);
    const cut = answer.value.groups[0]!.masses;
    for (const second of [0.3, 1, 1.6]) near(read(cut, second)[0], read(plain, second)[0]!, 1e-9, "place");
    assert.ok(cut.every((mass) => mass.phase !== 2));
  });

  test("a friction that nobody states holds, and is named", (): void => {
    const own: IContact = region(0, 0, 0.3);
    const answer = move({ bodies: Int32Array.of(0), wishes: [], start: rest(0, 1), end: rest(0.1, 1), phases: [phase(0, 0, 1, 72, [{ ...own, at: { ...own.at, friction: null } }])] });
    assert.ok(answer.success);
    assert.deepEqual(answer.warnings?.map(({ kind }) => kind), ["missing"]);
  });

  test("a wish outside the time of its group is named and counts at the nearest second", (): void => {
    const answer = move({
      bodies: Int32Array.of(0), phases: [phase(0, 0, 1, 72, [region(0, 0, 0.3)])], end: null, start: rest(0, 1), wishes: [wish(5, [1, 0, 0, 0.1])],
    });
    const { group, kind } = missing(answer);
    assert.equal(kind, "range");
    assert.ok(group.missed[0]! < 1e-3);
    near(read(group.masses, 1)[0], 0.1, 1e-3, "place");
  });
});

test.each([8, 16])("unrelated clocks leave %i reversing hold pairs and one free group independent", (count) => {
  const pairs = Array.from({ length: count }, (_, index) => {
    const change = (index + 1) / (count + 1);
    return [0, 1].map((member): IGroup => {
      const body = 2 * index + member;
      return {
        bodies: Int32Array.of(body), wishes: [], start: rest(0, 1 + member), end: null,
        phases: [0, 1].map((i) => phase(i, i ? change : 0, i ? 1 : change,
          member ? 12 : 30, i === member ? [region(body, 0, 0.3)] : [])),
      };
    });
  });
  const free: IGroup = {
    bodies: Int32Array.of(2 * count), wishes: [], start: rest(0, 4), end: null,
    phases: [phase(0, 0, 1, 2, [])],
  };
  const interval = { start: 0, end: 1 };
  const groups = [...pairs.flat(), free];
  const holds = pairs.map((_, i) => ({ relation: 2 * count + i, a: 2 * i, b: 2 * i + 1, interval }));
  const combined = acceptStaged(AutoMovieKinematicsMassMovement.move({ groups, holds, gravity, tolerance: 1e-3 }));
  assert.deepEqual(combined.groups.at(-1), alone(free));
  for (const [i, pair] of pairs.entries()) {
    const single = acceptStaged(AutoMovieKinematicsMassMovement.move({
      groups: pair, holds: [{ ...holds[i]!, a: 0, b: 1 }], gravity, tolerance: 1e-3,
    }));
    assert.deepEqual(combined.groups.slice(2 * i, 2 * i + 2), single.groups);
    for (const [member, { masses }] of single.groups.entries()) {
      assert.equal(masses.length, 2);
      const record = masses[member]!;
      near(evaluateStagedCurve(record.load!.force, record.interval.start)[1], 42 * FALL, 1e-6, "shared load");
    }
  }
});

test("weight passes across a hold in both directions, once per pair", (): void => {
  const member = (body: number, mass: number): IGroup => ({
    bodies: Int32Array.of(body), wishes: [], start: rest(0, 1 + body), end: null,
    phases: [0, 1].map((i) => phase(i, i, i + 1, mass, i === body ? [region(body, 0, 0.3)] : [])),
  });
  const a = member(0, 60);
  const b = member(1, 400);
  for (const groups of [[a, b], [b, a]]) for (const count of [1, 2]) {
    const answer = acceptStaged(AutoMovieKinematicsMassMovement.move({
      gravity, tolerance: 1e-3, groups,
      holds: Array.from({ length: count }, (_, relation) => ({ relation, a: 0, b: 1, interval: { start: 0, end: 2 } })),
    }));
    for (const { masses } of answer.groups) {
      assert.equal(masses.length, 2);
      for (const { bodies, phase, interval, centre, mass, load } of masses) {
        assert.ok(load);
        for (const second of [interval.start, interval.start + 0.5, interval.end]) {
          near(evaluateStagedCurve(centre, second)[1], 1 + bodies[0]!, 1e-9, "height");
          const weight = phase === bodies[0] ? 460 : mass;
          near(evaluateStagedCurve(load.force, second)[1], weight * FALL, 1e-6, "vertical reaction");
          for (const value of evaluateStagedCurve(load.moment, second)) near(value, 0, 1e-9, "turn");
        }
      }
    }
  }
});

test("independent changes of torque and point of application reach the load record", (): void => {
  const pulse = (axis: number): IAutoMovieStagedCurve => {
    const coefficients = new Float64Array(48);
    coefficients[12 + 4 * axis + 1] = 100;
    coefficients[24 + 4 * axis] = 1;
    coefficients[24 + 4 * axis + 1] = -100;
    return { kind: "place", width: 3, times: Float64Array.of(0, 0.02, 0.03, 0.04, 1), coefficients };
  };
  for (const mode of ["torque", "arm", "inner", "bow"]) {
    const twist = constant(1, [0, 0, 0]);
    if (mode === "torque") {
      const one = pulse(1);
      for (let i = 0; i < one.coefficients.length; ++i) one.coefficients[i] = one.coefficients[i]! * 10;
      Object.assign(twist, one);
    }
    if (mode === "bow") twist.coefficients.set([0, 4, -4, 0], 4);
    const inner = constant(1, [0, 0, 0]);
    if (mode === "inner") inner.coefficients.set([0, 0, 2, -4 / 3], 4);
    const { masses } = alone({
      bodies: Int32Array.of(0), start: rest(0, 1), end: rest(0, 1), wishes: [],
      base: constant(1, [0, 1, 0]),
      phases: [{
        ...phase(0, 0, 1, 72, [region(0, 0, 0.3)]), inner,
        applied: [{ statement: 1, force: constant(1, [0, 0, mode === "arm" ? -10 : 0]), moment: twist,
          ...(mode === "arm" && { at: pulse(0) }) }],
      }],
    });
    const record = masses[0]!;
    for (const second of [0, 0.02, 0.025, 0.03, 0.035, 0.04, 0.125, 0.5, 0.875, 1]) {
      const turn = 4 * second * (1 - second);
      const expected = mode === "inner" ? turn : mode === "bow" ? -turn
        : -10 * Math.max(0, 1 - 100 * Math.abs(second - 0.03));
      near(evaluateStagedCurve(record.load!.moment, second)[1], expected, 1e-8, mode);
    }
  }
});

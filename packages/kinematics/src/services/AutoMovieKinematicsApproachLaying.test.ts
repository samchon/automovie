import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { AutoMovieKinematicsApproachLaying } from "./AutoMovieKinematicsApproachLaying";
import { AutoMovieKinematicsEasedStep } from "./AutoMovieKinematicsEasedStep";

describe("The way to a target", (): void => {
  const pose = (value: number, rate: number | null): IAutoMovieResolvedPose => ({
    bodies: [{
      body: 0, root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values: Float64Array.of(value),
      velocity: null, rates: rate === null ? null : Float64Array.of(rate),
    }],
  });
  const lay = (
    targets: readonly (Pick<AutoMovieKinematicsApproachLaying.ITarget, "second" | "pose"> & Partial<AutoMovieKinematicsApproachLaying.ITarget>)[],
  ): IAutoMovieStagingResult<AutoMovieKinematicsApproachLaying.ILaid, AutoMovieKinematicsApproachLaying.ILaid> =>
    AutoMovieKinematicsApproachLaying.lay({
      from: pose(-20, null), over: null, start: 1, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 }, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0), tolerances: Float64Array.of(1e-3) }],
      targets: targets.map((target) => ({ through: [], own: [], beside: [], time: { begin: 1, peak: 0.5, share: 1, stop: null }, ...target })),
    });
  const read = (laid: AutoMovieKinematicsApproachLaying.ILaid, second: number, order: 0 | 1 | 2): number =>
    evaluateStagedCurve(laid.pieces[0]?.coordinates[0], second, order)[0]!;

  test("from rest to rest it is half way in half the time and rests at both ends", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null) }]));
    assert.ok(Math.abs(read(pieces, 1, 0) + 20) < 1e-9 && Math.abs(read(pieces, 3, 0) - 30) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2, 0) - 5) < 1e-6);
    for (const second of [1, 3]) for (const order of [1, 2] as const) assert.ok(Math.abs(read(pieces, second, order)) < 1e-6);
  });

  test("an early peak is early", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), time: { begin: 1, peak: 0.4, share: 1, stop: null } }]));
    const speeds = Array.from({ length: 201 }, (_, index) => read(pieces, 1 + index / 100, 1));
    assert.ok(Math.abs(speeds.indexOf(Math.max(...speeds)) / 100 - 0.8) < 0.02);
  });

  test("a target that is met with speed is not fetched from behind, and the movement runs on", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, 60), time: { begin: 1, peak: 0.5, share: null, stop: null } }]));
    assert.ok(Math.abs(read(pieces, 3, 0) - 30) < 1e-6 && Math.abs(read(pieces, 3, 1) - 60) < 1e-6);
    for (let index = 0; index <= 200; index += 1) assert.ok(read(pieces, 1 + index / 100, 1) >= -1e-6);
    assert.ok(read(pieces, 3.2, 0) > 30);
  });

  test("a speed that only a way back could gain is lowered and told", (): void => {
    // Three times the mean speed of 50 degrees in 2 seconds is 75.
    const answer = lay([{ second: 3, pose: pose(30, 100), time: { begin: 1, peak: 0.5, share: null, stop: null } }]);
    assert.deepEqual(answer.success ? [] : answer.errors.map((one) => one.kind), ["missed"]);
    assert.ok(Math.abs(read(answer.value, 3, 0) - 30) < 1e-6 && Math.abs(read(answer.value, 3, 1) - 75) < 1e-3);
  });

  test("two targets are met without a stop where it turns", (): void => {
    const pieces = acceptStaged(lay([
      { second: 1.5, pose: pose(-30, null) },
      { second: 1.8, pose: pose(-10, null), time: { begin: 1.44, peak: 0.5, share: 0.68, stop: null } },
    ]));
    assert.ok(Math.abs(read(pieces, 1.5, 0) + 30) < 1e-6 && Math.abs(read(pieces, 1.8, 0) + 10) < 1e-6);
    assert.ok(read(pieces, 1.5, 2) > 100 && read(pieces, 1.8, 1) > 0);
    for (let index = 0; index <= 80; index += 1) assert.ok(read(pieces, 1 + index / 100, 0) > -30.01);
    assert.ok(Math.abs(read(pieces, 1.5, 1)) < 1e-3);
    assert.deepEqual(pieces.beyond, []);
  });

  test("a speed against the way is met, and how far it goes past is told", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, -20), time: { begin: 1, peak: 0.5, share: null, stop: null } }]));
    assert.ok(Math.abs(read(pieces, 3, 0) - 30) < 1e-6 && Math.abs(read(pieces, 3, 1) + 20) < 1e-6);
    const highest = Math.max(...Array.from({ length: 2001 }, (_, index) => read(pieces, 1 + index / 1000, 0)));
    const [beyond] = pieces.beyond;
    assert.ok(beyond && beyond.target === 0 && beyond.amount > 0.01 && Math.abs(beyond.amount - (highest - 30)) < 1e-3);
  });

  test("what still moves comes to rest in the stated seconds", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, 60), time: { begin: 1, peak: 0.5, share: null, stop: 0.2 } }]));
    assert.ok(Math.abs(read(pieces, 3, 1) - 60) < 1e-6 && Math.abs(read(pieces, 3.2, 1)) < 1e-6);
    // An even loss of speed takes half of the speed times the seconds.
    assert.ok(Math.abs(read(pieces, 3.2, 0) - 36) < 0.5);
  });

  test("a coordinate with little room stops by itself, and another one goes on as before", (): void => {
    const both = (rate: number | null): IAutoMovieResolvedPose => ({
      bodies: pose(0, null).bodies.map((body) => ({ ...body, values: Float64Array.of(rate === null ? -20 : 30, rate === null ? -20 : 30), rates: rate === null ? null : Float64Array.of(rate, rate) })),
    });
    const [free, short] = [null, 0.05].map((stop) => acceptStaged(AutoMovieKinematicsApproachLaying.lay({
      from: both(null), over: null, start: 1, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 }, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1), tolerances: Float64Array.of(1e-3, 1e-3) }],
      targets: [{
        second: 3, pose: both(60), through: [], beside: [], time: { begin: 1, peak: 0.5, share: null, stop: null },
        own: [{ body: 0, coordinate: 1, begin: 1, peak: 0.5, share: null, stop }],
      }],
    })));
    assert.ok(free && short);
    for (let index = 0; index <= 60; index += 1) assert.equal(read(short, 1 + index / 20, 0), read(free, 1 + index / 20, 0));
    assert.ok(Math.abs(evaluateStagedCurve(short.pieces[0]?.coordinates[1], 3.05, 1)[0] ?? 1) < 1e-6);
    assert.ok(read(short, 3.05, 1) > 1);
  });

  test("poses on the way are passed and leave both ends as they were", (): void => {
    const passed = [[1.4, -15], [2, 8], [2.7, 24]].map(([second = 0, value = 0]) => ({ second, pose: pose(value, null) }));
    for (const through of [passed.slice(1, 2), passed]) {
      const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), through }]));
      for (const { second, pose: met } of through) assert.ok(Math.abs(read(pieces, second, 0) - (met.bodies[0]?.values[0] ?? 0)) < 1e-6);
      for (const second of [1, 3]) for (const order of [1, 2] as const) assert.ok(Math.abs(read(pieces, second, order)) < 1e-6);
    }
  });

  test("a stated movement goes out and comes back, and the target is met all the same", (): void => {
    const beside = [[1, 2, 40], [2, 3, -40]].map(([begin = 0, end = 0, change = 0]) => ({ body: 0, coordinate: 0, begin, end, peak: 0.5, change }));
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(-20, null), beside }]));
    assert.ok(Math.abs(read(pieces, 2, 0) - 20) < 1e-6 && Math.abs(read(pieces, 3, 0) + 20) < 1e-6);
    const further = acceptStaged(lay([{ second: 3, pose: pose(30, null), beside: beside.slice(0, 1) }]));
    assert.ok(Math.abs(read(further, 3, 0) - 30) < 1e-6);
  });

  test("a coordinate with its own time waits for it", (): void => {
    const pieces = acceptStaged(lay([{ second: 3, pose: pose(30, null), own: [{ body: 0, coordinate: 0, begin: 2, peak: 0.5, share: 1, stop: null }] }]));
    assert.ok(Math.abs(read(pieces, 1.9, 0) + 20) < 1e-9);
    assert.ok(Math.abs(read(pieces, 2.5, 0) - 5) < 1e-6);
  });

  test("what is asked to be somewhere without any time is told only when it is not there yet", (): void => {
    const at = (value: number) => lay([{ second: 2, pose: pose(30, null) }, { second: 3, pose: pose(value, null), time: { begin: 3, peak: 0.5, share: 1, stop: null } }]);
    const there = acceptStaged(at(30));
    assert.ok(Math.abs(read(there, 2.5, 0) - 30) < 1e-9 && Math.abs(read(there, 3, 0) - 30) < 1e-9);
    const elsewhere = at(10);
    assert.deepEqual(elsewhere.success ? [] : elsewhere.errors.map(({ kind }) => kind), ["conflict"]);
  });

  // A step is a cube of the time at first and grows slower later, so after a third of the time it has done at least 1/27 of its way.
  test.each([
    { name: "a hinge", way: 30, seconds: 2, product: 2.613 }, { name: "a slide back", way: -0.3, seconds: 0.15, product: 2.9 },
  ])("$name whose room is known gains its speed at the target by one step from its begin on", ({ way, seconds, product }): void => {
    const least: number = acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "product", product: 2.95 } })).share;
    const speed: number = (product * way) / seconds;
    const pieces = acceptStaged(lay([{ second: 1 + seconds, pose: pose(-20 + way, speed), time: { begin: 1, peak: 0.5, share: null, least, stop: null } }]));
    /** What it has done of its way at a share of the time to its target. */
    const done = (share: number): number => (read(pieces, 1 + share * seconds, 0) + 20) / way;
    assert.ok(done(1 / 3) >= 1 / 27, `${done(1 / 3)} of the way after a third of the time`);
    for (let index = 1; index <= 100; index += 1) assert.ok(done(index / 100) >= done((index - 1) / 100), `it never goes back at ${index}`);
    assert.ok(Math.abs(done(1) - 1) <= 1e-9 && Math.abs(read(pieces, 1 + seconds, 1) / speed - 1) <= 1e-6);
    // Behind the target it goes as far as a step that has done 0.32 there, and rests.
    assert.ok(Math.abs(done(100) - 1 / 0.32) <= 1e-6 && read(pieces, 1 + 100 * seconds, 1) === 0, `${done(100)}`);
    assert.deepEqual(pieces.beyond, []);
  });

  // Rest to rest over a way s in T seconds needs an acceleration of 4 s / T^2 at least. With a greatest speed v
  // the way is v times the seconds without one ramp, so each of both ramps lasts T - s / v and it needs v / (T - s / v).
  test.each([
    { name: "a hinge of a leg", from: -20, way: 49.09, seconds: 0.2, speed: 700, acceleration: 7200, needs: 4909, greatest: 490.9 },
    { name: "a slide of a machine that may not go faster", from: 0.1, way: 0.4, seconds: 0.5, speed: 1.2, acceleration: 7.3, needs: 7.2, greatest: 1.2 },
    { name: "a hinge that no way can bring there", from: -20, way: 49.09, seconds: 0.2, speed: 700, acceleration: 4800, needs: null, greatest: null },
    { name: "a slide whose eased way keeps its limits", from: 0.1, way: 0.4, seconds: 0.5, speed: 3, acceleration: 40, needs: null, greatest: null },
  ])("$name goes by the least acceleration only where that keeps a limit which the eased way passes", ({ from, way, seconds, speed, acceleration, needs, greatest }): void => {
    const laid = (limits: Partial<AutoMovieKinematicsApproachLaying.IUnknown>): AutoMovieKinematicsApproachLaying.ILaid => acceptStaged(AutoMovieKinematicsApproachLaying.lay({
      from: pose(from, null), over: null, start: 1, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 },
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0), tolerances: Float64Array.of(1e-3), ...limits }],
      targets: [{ second: 1 + seconds, pose: pose(from + way, null), through: [], own: [], beside: [], time: { begin: 1, peak: 0.5, share: 1, stop: null } }],
    }));
    const eased = laid({});
    const limited = laid({ speeds: Float64Array.of(speed), accelerations: Float64Array.of(acceleration) });
    if (needs === null) return assert.deepEqual(limited, eased);
    const most = (order: 1 | 2): number =>
      Math.max(...Array.from({ length: 1001 }, (_, index) => Math.abs(read(limited, 1 + (seconds * index) / 1000, order))));
    assert.ok(Math.abs(most(2) - needs) <= 1e-6 * needs, `${most(2)} is not ${needs}`);
    assert.ok(Math.abs(most(1) - greatest!) <= 1e-6 * greatest!, `${most(1)} is not ${greatest}`);
    assert.ok(Math.abs(read(limited, 1 + seconds, 0) - from - way) <= 1e-9 && Math.abs(read(limited, 1 + seconds, 1)) <= 1e-9);
  });

  // Braking evenly from the speed v needs a way of v^2 / 2 a: 31 degrees for the knee, 0.03 m for the slide.
  test.each([
    { name: "a knee that a leave opened", from: 56.39, rate: -817, to: 59.85, seconds: 0.4, least: 2, most: 140, speed: 1080, acceleration: 10800 },
    { name: "the same hinge the other way round", from: 85.61, rate: 817, to: 82.15, seconds: 0.4, least: 2, most: 140, speed: 1080, acceleration: 10800 },
    { name: "a slide with little room, which has to be back sooner", from: 0.1, rate: -2, to: 0.15, seconds: 0.5, least: 0, most: 1, speed: 3, acceleration: 66 },
  ])("$name brakes within its range and its limits", ({ from, rate, to, seconds, least, most, speed, acceleration }): void => {
    const laid = (limits: Partial<AutoMovieKinematicsApproachLaying.IUnknown>): AutoMovieKinematicsApproachLaying.ILaid => acceptStaged(AutoMovieKinematicsApproachLaying.lay({
      from: pose(from, rate), over: null, start: 1, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 },
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0), tolerances: Float64Array.of(1e-3), ...limits }],
      targets: [{ second: 1 + seconds, pose: pose(to, null), through: [], own: [], beside: [], time: { begin: 1, peak: 0.5, share: 1, stop: null } }],
    }));
    const all = (one: AutoMovieKinematicsApproachLaying.ILaid, order: 0 | 1 | 2): readonly number[] =>
      Array.from({ length: 401 }, (_, index) => read(one, 1 + (seconds * (index + 0.5)) / 401, order));
    const [free, wide] = [laid({}), laid({ leasts: Float64Array.of(least - 1000), mosts: Float64Array.of(most + 1000) })];
    assert.deepEqual(wide, free);
    assert.ok(Math.min(...all(free, 0)) < least || Math.max(...all(free, 0)) > most);

    const kept = laid({ leasts: Float64Array.of(least), mosts: Float64Array.of(most), speeds: Float64Array.of(speed), accelerations: Float64Array.of(acceleration) });
    assert.ok(Math.min(...all(kept, 0)) >= least && Math.max(...all(kept, 0)) <= most, `from ${Math.min(...all(kept, 0))} to ${Math.max(...all(kept, 0))}`);
    assert.ok(Math.max(...all(kept, 1).map(Math.abs)) <= speed && Math.max(...all(kept, 2).map(Math.abs)) <= acceleration);
    assert.ok(Math.abs(read(kept, 1, 1) / rate - 1) <= 1e-9 && Math.abs(read(kept, 1, 0) - from) <= 1e-9);
    assert.ok(Math.abs(read(kept, 1 + seconds, 0) - to) <= 1e-9 && Math.abs(read(kept, 1 + seconds, 1)) <= 1e-9);
  });

  // The speed at each end needs a way of v^2 / 2 a on the side to which it goes. The way between both is much too short to gain either.
  test.each([
    { name: "a knee between a leave and a landing", places: [56.39, 59.85], rates: [-817, 751], seconds: 0.4, least: 2, most: 140, speed: 1080, acceleration: 10800 },
    // A step from rest to rest, eased or level, and a speed that runs out beside it need 10,970 and more. One cubic needs 4 v / T - 6 x / T^2 = 10,544.
    { name: "a knee that is still opening and has to stand soon", places: [59.853, 30], rates: [-751.1, 0], seconds: 0.2, least: 2, most: 140, speed: 1080, acceleration: 10800 },
    { name: "a slide of a machine that starts at rest", places: [0.3, 0.32], rates: [0, 1.5], seconds: 0.6, least: 0, most: 1, speed: 2, acceleration: 30 },
    { name: "a hinge that goes on through a target", places: [10, 12, 14], rates: [0, 200, 0], seconds: 0.4, least: -40, most: 40, speed: 400, acceleration: 6000 },
  ])("$name meets its speeds within its range and its limits", ({ places, rates, seconds, least, most, speed, acceleration }): void => {
    const laid: AutoMovieKinematicsApproachLaying.ILaid = acceptStaged(AutoMovieKinematicsApproachLaying.lay({
      from: pose(places[0]!, rates[0]!), over: null, start: 1, tolerance: { distance: 1e-3, angle: 0.01, time: 1e-3 },
      unknowns: [{
        body: 0, root: false, coordinates: Int32Array.of(0), tolerances: Float64Array.of(1e-3),
        leasts: Float64Array.of(least), mosts: Float64Array.of(most), speeds: Float64Array.of(speed), accelerations: Float64Array.of(acceleration),
      }],
      targets: places.slice(1).map((place, k) => ({
        second: 1 + (k + 1) * seconds, pose: pose(place, rates[k + 1]!), through: [], own: [], beside: [], time: { begin: 1 + k * seconds, peak: 0.5, share: null, stop: null },
      })),
    }));
    const [curve] = laid.pieces[0]!.coordinates;
    places.forEach((place, k) => {
      const at: number = 1 + k * seconds;
      assert.ok(Math.abs(read(laid, at, 0) - place) <= 1e-6, `${read(laid, at, 0)} is not ${place}`);
      for (const side of [-1, 1]) {
        const beside: number = at + side * 1e-9;
        if (beside < 1 || beside > 1 + (places.length - 1) * seconds) continue;
        assert.ok(Math.abs(read(laid, beside, 1) - rates[k]!) <= 1e-4 * speed, `a rate of ${read(laid, beside, 1)} for ${rates[k]} at ${at} s`);
      }
    });
    const [ofValue, ofSpeed, ofAcceleration] = ([0, 1, 2] as const).map((order) =>
      Array.from({ length: 1001 }, (_, index) => evaluateStagedCurve(curve, 1 + ((places.length - 1) * seconds * (index + 0.5)) / 1001, order)[0]!));
    assert.ok(Math.min(...ofValue!) >= least && Math.max(...ofValue!) <= most, `from ${Math.min(...ofValue!)} to ${Math.max(...ofValue!)}`);
    assert.ok(Math.max(...ofSpeed!.map(Math.abs)) <= speed, `${Math.max(...ofSpeed!.map(Math.abs))} in a second`);
    assert.ok(Math.max(...ofAcceleration!.map(Math.abs)) <= acceleration * (1 + 1e-9), `${Math.max(...ofAcceleration!.map(Math.abs))} in a second squared`);
  });
});

describe("Ways through many targets", (): void => {
  type Target = AutoMovieKinematicsApproachLaying.ITarget;
  const TOLERANCE = { distance: 1e-3, angle: 0.01, time: 1e-3 };
  const PLACE = { x: 0, y: 0, z: 0 };
  const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

  /** Reproducible numbers from 0 to 1. */
  const draw = (seed: number): (() => number) => {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 2 ** 32;
    };
  };
  const pose = (values: readonly number[], rates: readonly number[] | null = null): IAutoMovieResolvedPose => ({
    bodies: [{ body: 0, root: { position: PLACE, rotation: UPRIGHT }, values: Float64Array.from(values), velocity: null, rates: rates && Float64Array.from(rates) }],
  });
  const target = (second: number, met: IAutoMovieResolvedPose, begin: number, more: Partial<Target["time"]> = {}): Target => ({
    second, pose: met, through: [], own: [], beside: [], time: { begin, peak: 0.5, share: 1, stop: null, ...more },
  });
  const moving = (from: IAutoMovieResolvedPose, tolerances: readonly number[] = []): Pick<AutoMovieKinematicsApproachLaying.IProps, "unknowns"> => {
    const coordinates = Int32Array.from(from.bodies[0]?.values.keys() ?? []);
    return { unknowns: [{ body: 0, root: false, coordinates, tolerances: Float64Array.from(coordinates, (one) => tolerances[one] ?? TOLERANCE.distance) }] };
  };
  const ask = (
    from: IAutoMovieResolvedPose, targets: readonly Target[], more: Partial<AutoMovieKinematicsApproachLaying.IProps> = {},
  ): AutoMovieKinematicsApproachLaying.IProps => ({
    from, over: null, start: 0, targets, tolerance: TOLERANCE,
    ...moving(from), ...more,
  });
  const lay = (...props: Parameters<typeof ask>): AutoMovieKinematicsApproachLaying.ILaid =>
    acceptStaged(AutoMovieKinematicsApproachLaying.lay(ask(...props)));
  const curveOf = (laid: AutoMovieKinematicsApproachLaying.ILaid, coordinate: number = 0): IAutoMovieStagedCurve => {
    const curve = laid.pieces[0]?.coordinates[coordinate];
    assert.ok(curve);
    return curve;
  };
  const near = (value: number, expected: number, within: number): void =>
    assert.ok(Math.abs(value - expected) <= within, `${value} is not ${expected} within ${within}`);

  /** Ways from 0.05 to 5 in 0.2 to 1.2 seconds, one coordinate. */
  const chain = (random: () => number, overlap: number, most: number): { readonly at: readonly number[]; readonly to: readonly number[]; readonly begin: readonly number[] } => {
    const [at, to, begin] = [[0], [0], [0]];
    const count = 1 + Math.floor(random() * most);
    for (let k = 1; k <= count; k += 1) {
      const gap = 0.2 + random();
      begin.push(Math.max(0, (at[k - 1] ?? 0) - overlap * gap));
      at.push((at[k - 1] ?? 0) + gap);
      to.push((to[k - 1] ?? 0) + (random() < 0.5 ? -1 : 1) * 0.05 * 100 ** random());
    }
    return { at, to, begin };
  };

  test("every value and every rate is met without a jump of the acceleration", (): void => {
    const random = draw(7);
    let undecided = 0;
    for (let index = 0; index < 300; index += 1) {
      const { at, to, begin } = chain(random, 0.3 * random(), 8);
      const rates = at.map((second, k) => {
        if (k === 0 || random() < 0.5) return null;
        const mean = ((to[k] ?? 0) - (to[k - 1] ?? 0)) / (second - (begin[k] ?? 0));
        return (6 * random() - 3) * mean * 0.99;
      });
      const answer = AutoMovieKinematicsApproachLaying.lay(ask(pose([0]), at.slice(1).map((second, k) =>
        target(second, pose([to[k + 1] ?? 0], typeof rates[k + 1] === "number" ? [rates[k + 1] ?? 0] : null), begin[k + 1] ?? 0, { share: typeof rates[k + 1] === "number" ? null : 1 }))));
      // Movements that do not decide their sizes follow one another, and all is still met.
      if (!answer.success) {
        assert.ok(answer.errors.every((one) => one.kind === "undecided" && !one.reason.includes("without the asked speeds")));
        undecided += 1;
      }
      const curve = curveOf(answer.value);
      const size = Math.max(...curve.coefficients.map(Math.abs));
      at.forEach((second, k) => {
        near(evaluateStagedCurve(curve, second, 0)[0]!, to[k] ?? 0, 1e-9 * size);
        const rate = rates[k];
        if (typeof rate === "number") near(evaluateStagedCurve(curve, second, 1)[0]!, rate, 1e-9 * size);
      });
      for (let piece = 1; piece < curve.times.length - 1; piece += 1) {
        const u = (curve.times[piece] ?? 0) - (curve.times[piece - 1] ?? 0);
        const [a = 0, b = 0, c = 0, d = 0, value = 0, rate = 0, bend = 0] = curve.coefficients.slice(4 * piece - 4, 4 * piece + 3);
        near(a + u * (b + u * (c + u * d)), value, 1e-9 * size);
        near(b + u * (2 * c + 3 * u * d), rate, 1e-9 * size);
        near(2 * c + 6 * u * d, 2 * bend, 1e-9 * size);
      }
    }
    assert.ok(undecided <= 6, `${undecided} undecided`);
  });

  test("no turning point is passed and no way goes back, for early and late peaks", (): void => {
    const random = draw(11);
    for (let index = 0; index < 200; index += 1) {
      const { at, to, begin } = chain(random, 0.2 * random(), 8);
      const peak = (1 + random()) / 3;
      const laid = lay(pose([0]), at.slice(1).map((second, k) => target(second, pose([to[k + 1] ?? 0]), begin[k + 1] ?? 0, { peak })));
      assert.deepEqual(laid.beyond, []);
      const curve = curveOf(laid);
      for (let k = 1; k < at.length; k += 1) {
        const [from, gap] = [at[k - 1] ?? 0, (at[k] ?? 0) - (at[k - 1] ?? 0)];
        const way = (to[k] ?? 0) - (to[k - 1] ?? 0);
        let furthest = 0;
        for (let step = 0; step <= 40; step += 1) {
          const done = (evaluateStagedCurve(curve, from + (gap * step) / 40, 0)[0]! - (to[k - 1] ?? 0)) * Math.sign(way);
          assert.ok(done >= furthest - TOLERANCE.distance && done <= Math.abs(way) + TOLERANCE.distance);
          furthest = Math.max(furthest, done);
        }
      }
    }
  });

  test("back and forth it turns at the stated second without a halt", (): void => {
    const curve = curveOf(lay(pose([0]), [target(0.5, pose([-1]), 0), target(0.8, pose([1]), 0.44)]));
    near(evaluateStagedCurve(curve, 0.5, 0)[0] ?? 0, -1, 1e-9);
    near(evaluateStagedCurve(curve, 0.5, 1)[0] ?? 1, 0, 1e-9);
    assert.ok((evaluateStagedCurve(curve, 0.5, 2)[0] ?? 0) > 1);
    for (let index = 0; index <= 80; index += 1) assert.ok((evaluateStagedCurve(curve, index / 100, 0)[0] ?? -2) >= -1 - 1e-6);
  });

  test("a changed target leaves the later gaps bit for bit as they were", (): void => {
    const places = Array.from({ length: 10 }, (_, index) => index * (1 + index / 10));
    const [kept, moved] = [0, 0.3].map((shift) =>
      curveOf(lay(pose([0]), places.slice(1).map((place, k) => target(k + 1, pose([place + (k === 4 ? shift : 0)]), Math.max(0, k - 0.2))))));
    assert.ok(kept && moved);
    for (let index = 0; index <= 30; index += 1)
      assert.equal(evaluateStagedCurve(moved, 6 + index / 10, 0)[0], evaluateStagedCurve(kept, 6 + index / 10, 0)[0]);
    assert.notEqual(evaluateStagedCurve(moved, 5, 0)[0], evaluateStagedCurve(kept, 5, 0)[0]);
  });

  test("a movement beside the main one is added to it", (): void => {
    const plain = curveOf(lay(pose([0]), [target(1, pose([2]), 0)]));
    const beside = [[0.2, 0.5, 1], [0.5, 0.9, -1]].map(([begin = 0, end = 0, change = 0]) => ({ body: 0, coordinate: 0, begin, end, peak: 0.5, change }));
    const both = curveOf(lay(pose([0]), [{ ...target(1, pose([2]), 0), beside }]));
    near(evaluateStagedCurve(both, 0.5, 0)[0] ?? 0, (evaluateStagedCurve(plain, 0.5, 0)[0] ?? 0) + 1, 1e-9);
    near(evaluateStagedCurve(both, 0.95, 0)[0] ?? 0, evaluateStagedCurve(plain, 0.95, 0)[0] ?? 1, 1e-9);
  });

  test("a speed that one coordinate cannot gain is lowered for it alone, and names it and the longest time", (): void => {
    const rates = [1, -2, 4];
    const at = (factor: number): IAutoMovieStagingResult<AutoMovieKinematicsApproachLaying.ILaid, AutoMovieKinematicsApproachLaying.ILaid> =>
      AutoMovieKinematicsApproachLaying.lay(ask(pose([0, 0, 0]), [target(1, pose([1, 1, 1], rates.map((rate) => factor * rate)), 0, { share: null })]));
    const lowered = at(1);
    assert.ok(!lowered.success);
    assert.deepEqual(lowered.errors.map((one) => one.kind), ["missed"]);
    assert.match(lowered.errors[0]?.reason ?? "", /coordinate 2/);
    assert.match(String(lowered.errors[0]?.fix), /0\.75 s/);
    [1, -2, 3].forEach((rate, coordinate) => {
      near(evaluateStagedCurve(curveOf(lowered.value, coordinate), 1, 0)[0] ?? 0, 1, 1e-9);
      near(evaluateStagedCurve(curveOf(lowered.value, coordinate), 1, 1)[0] ?? 0, rate, 1e-5);
    });
    const slower = acceptStaged(at(0.7));
    rates.forEach((rate, coordinate) => {
      near(evaluateStagedCurve(curveOf(slower, coordinate), 1, 0)[0] ?? 0, 1, 1e-9);
      near(evaluateStagedCurve(curveOf(slower, coordinate), 1, 1)[0] ?? 0, 0.7 * rate, 1e-9);
    });
  });

  test("it comes to rest in half of the way that the speed would go in these seconds", (): void => {
    const curve = curveOf(lay(pose([0]), [target(2, pose([1000], [1000]), 0, { share: null, stop: 0.05 })]));
    near(evaluateStagedCurve(curve, 2.05, 0)[0] ?? 0, 1025, 1e-6);
    near(evaluateStagedCurve(curve, 2.05, 1)[0] ?? 1, 0, 1e-6);
    near(evaluateStagedCurve(curve, 2, 1)[0] ?? 0, 1000, 1e-6);
  });

  test("a speed that is there runs out within the way", (): void => {
    const curve = curveOf(lay(pose([0], [1]), [target(1, pose([1]), 0)]));
    near(evaluateStagedCurve(curve, 0, 1)[0] ?? 0, 1, 1e-12);
    for (let index = 0; index <= 100; index += 1) assert.ok((evaluateStagedCurve(curve, index / 100, 1)[0] ?? -1) >= -1e-9);
    near(evaluateStagedCurve(curve, 1, 1)[0] ?? 1, 0, 1e-9);
    // Half of a way that is shorter than the speed needs is passed, and that is told.
    const [beyond] = lay(pose([0], [3]), [target(1, pose([1]), 0)]).beyond;
    assert.ok(beyond?.target === 0 && beyond.amount > 0.01);
  });

  test("each coordinate is named by the tolerance of its own unit", (): void => {
    const [from, to] = [pose([0, 0, 0], [3, 3, 3]), pose([1, 1, 1])];
    const all = lay(from, [target(1, to, 0)]).beyond;
    assert.deepEqual(all.map((one) => one.coordinate), [0, 1, 2]);
    const amount = all[0]?.amount ?? 0;
    const some = lay(from, [target(1, to, 0)], moving(from, [amount / 2, 2 * amount, amount / 2])).beyond;
    assert.deepEqual(some.map((one) => one.coordinate), [0, 2]);
  });

  test("a way of 5 millimetres and one of 500 metres are the same curve", (): void => {
    const shape = (size: number): IAutoMovieStagedCurve =>
      curveOf(lay(pose([0]), [target(1, pose([size]), 0), target(1.7, pose([-size], [-2 * size]), 0.9, { share: null })], moving(pose([0]), [1e-3 * size])));
    const [small, great] = [shape(0.005), shape(500)];
    for (let index = 0; index <= 34; index += 1)
      near((evaluateStagedCurve(small, index / 20, 0)[0] ?? 0) * 1e5, evaluateStagedCurve(great, index / 20, 0)[0] ?? 1, 1e-8);
  });

  test("a pose in the middle bends the way and leaves one rise and one fall", (): void => {
    const curve = curveOf(lay(pose([0]), [{ ...target(1, pose([1]), 0), through: [{ second: 0.5, pose: pose([0.7]) }] }]));
    near(evaluateStagedCurve(curve, 0.5, 0)[0] ?? 0, 0.7, 1e-9);
    const speeds = Array.from({ length: 101 }, (_, index) => evaluateStagedCurve(curve, index / 100, 1)[0]!);
    const turns = speeds.filter((speed, index) => index > 0 && index < 100 && speed > (speeds[index - 1] ?? 0) && speed >= (speeds[index + 1] ?? 0));
    assert.equal(turns.length, 1);
    assert.ok(Math.min(...speeds) > -1e-9);
  });

  test("a way through poses at uneven seconds has no jump of value, rate or acceleration", (): void => {
    const random = draw(5);
    for (let index = 0; index < 50; index += 1) {
      let second = 0;
      const seconds = Array.from({ length: 1 + Math.floor(12 * random()) }, () => (second += 0.02 + random()));
      const end = second + 0.02 + random();
      const through = seconds.map((at) => ({ second: at, pose: pose([4 * random() - 2]) }));
      const curve = curveOf(lay(pose([0]), [{ ...target(end, pose([1]), 0), through }]));
      const size = Math.max(...curve.coefficients.map(Math.abs));
      for (const { second: at, pose: met } of through) near(evaluateStagedCurve(curve, at, 0)[0]!, met.bodies[0]?.values[0] ?? 0, 1e-9 * size);
      for (const order of [0, 1, 2] as const) {
        near(evaluateStagedCurve(curve, 0, order)[0]!, 0, 1e-9 * size);
        near(evaluateStagedCurve(curve, end, order)[0]!, order === 0 ? 1 : 0, 1e-9 * size);
      }
      for (let piece = 1; piece < curve.times.length - 1; piece += 1) {
        const u = (curve.times[piece] ?? 0) - (curve.times[piece - 1] ?? 0);
        const [a = 0, b = 0, c = 0, d = 0, value = 0, rate = 0, bend = 0] = curve.coefficients.slice(4 * piece - 4, 4 * piece + 3);
        near(a + u * (b + u * (c + u * d)), value, 1e-9 * size);
        near(b + u * (2 * c + 3 * u * d), rate, 1e-9 * size);
        near(2 * c + 6 * u * d, 2 * bend, 1e-9 * size);
      }
    }
  });

  test("a coordinate that begins later stands in a pose before that, and is told where the pose has it elsewhere", (): void => {
    const own = [{ body: 0, coordinate: 0, begin: 0.6, peak: 0.5, share: 1, stop: null }];
    const at = (value: number): ReturnType<typeof AutoMovieKinematicsApproachLaying.lay> =>
      AutoMovieKinematicsApproachLaying.lay(ask(pose([0]), [{ ...target(1, pose([1]), 0), own, through: [{ second: 0.5, pose: pose([value]) }] }]));
    const stands = acceptStaged(at(0));
    near(evaluateStagedCurve(curveOf(stands), 0.6, 0)[0] ?? 1, 0, 1e-12);
    const elsewhere = at(0.5);
    assert.deepEqual(elsewhere.success ? [] : elsewhere.errors.map((one) => one.kind), ["conflict"]);
    near(evaluateStagedCurve(curveOf(elsewhere.value), 0.5, 0)[0] ?? 1, 0, 1e-12);
  });

  test("a shifted target is taken over on the way without a jump", (): void => {
    const first = lay(pose([0]), [target(1, pose([1]), 0)]);
    const running = curveOf(first);
    const [value = 0, rate = 0, bend = 0] = ([0, 1, 2] as const).map((order) => evaluateStagedCurve(running, 0.4, order)[0] ?? 0);
    const laid = lay(pose([value], [rate]), [target(1.2, pose([1.5]), 0.4)], { over: first.pieces, start: 0.4 });
    const curve = curveOf(laid);
    near(evaluateStagedCurve(curve, 0.4, 0)[0] ?? 0, value, 1e-12);
    near(evaluateStagedCurve(curve, 0.4, 1)[0] ?? 0, rate, 1e-12);
    near(evaluateStagedCurve(curve, 0.4, 2)[0] ?? 0, bend, 1e-9);
    near(evaluateStagedCurve(curve, 1.2, 0)[0] ?? 0, 1.5, 1e-9);
    near(evaluateStagedCurve(curve, 1.2, 1)[0] ?? 1, 0, 1e-9);
    const elsewhere = AutoMovieKinematicsApproachLaying.lay(ask(pose([value + 0.1], [rate]), [target(1.2, pose([1.5]), 0.4)], { over: first.pieces, start: 0.4 }));
    assert.deepEqual(elsewhere.success ? [] : elsewhere.errors.map((one) => [one.kind, one.segments]), [["conflict", ["from"]]]);
    near(evaluateStagedCurve(curveOf(elsewhere.value), 0.4, 0)[0] ?? 0, value + 0.1, 1e-12);
    near(evaluateStagedCurve(curveOf(elsewhere.value), 1.2, 0)[0] ?? 0, 1.5, 1e-9);
  });

  test("a movement that runs in several times or comes again goes on below the new one like one curve", (): void => {
    const first = lay(pose([0]), [target(1, pose([1]), 0)]);
    const running = first.pieces[0];
    assert.ok(running);
    const curve = curveOf(first);
    const again: IAutoMovieStagedCurve = { ...curve, repeats: { count: 2, rise: Float64Array.of(1) } };
    const cases = [
      // Cut where the new movement has begun already, and gone on with behind it.
      [0.4, [{ ...running, interval: { start: 0, end: 0.7 } }, { ...running, interval: { start: 0.7, end: 1 } }]],
      [1.4, [{ ...running, interval: { start: 0, end: 2 }, coordinates: [again] }]],
    ] as const;
    for (const [start, over] of cases) {
      const [value = 0, rate = 0, bend = 0] = ([0, 1, 2] as const).map((order) => evaluateStagedCurve(over[0].coordinates[0] ?? null, start, order)[0] ?? 0);
      const laid = lay(pose([value], [rate]), [target(start + 0.8, pose([2.5]), start)], { over, start });
      near(evaluateStagedCurve(curveOf(laid), start, 0)[0] ?? 0, value, 1e-12);
      near(evaluateStagedCurve(curveOf(laid), start, 1)[0] ?? 0, rate, 1e-9);
      near(evaluateStagedCurve(curveOf(laid), start, 2)[0] ?? 0, bend, 1e-9);
      near(evaluateStagedCurve(curveOf(laid), start + 0.8, 0)[0] ?? 0, 2.5, 1e-9);
    }
  });

  const root = (position: IAutoMovieVector3, rotation: IAutoMovieQuaternion, linear: IAutoMovieVector3 | null = null): IAutoMovieResolvedPose => ({
    bodies: [{ body: 0, root: { position, rotation }, values: new Float64Array(0), velocity: linear && { linear, angular: PLACE }, rates: null }],
  });
  const free = { unknowns: [{ body: 0, root: true, coordinates: new Int32Array(0), tolerances: new Float64Array(0) }] };

  test.each([8, 16])("running pieces for %i bodies are grouped once", (count) => {
    const bodies = Array.from({ length: count }, (_, body) => ({ ...pose([0]).bodies[0]!, body }));
    let reads = 0;
    const over = bodies.map(({ body }) => ({
      get body() { ++reads; return body; },
      holder: -1, interval: { start: 0, end: 1 }, place: null, attitude: null,
      coordinates: [null], still: Float64Array.of(0),
    }));
    const unknowns = bodies.map(({ body }) => ({
      body, root: false, coordinates: Int32Array.of(0), tolerances: Float64Array.of(TOLERANCE.distance),
    }));
    const laid = lay({ bodies }, [], { over, unknowns });
    assert.ok(reads <= 8 * count);
    assert.equal(laid.pieces.length, count);
    for (const [i, piece] of laid.pieces.entries()) assert.equal(piece, over[i]);
  });

  test.each([-1, 1])("the movement toward %i cannot borrow a preceding rest", (change) => {
    const still = pose([0]);
    const hinge = lay(still, [target(1, still, 0), target(2, still, 0), target(3, pose([change]), 0)]);
    const place = root(PLACE, UPRIGHT);
    const body = lay(place, [
      target(1, place, 0), target(2, place, 0), target(3, root({ ...PLACE, x: change }, UPRIGHT), 0),
    ], free);
    for (const curve of [curveOf(hinge), body.pieces[0]!.place]) {
      for (const second of [0, 0.5, 1, 1.5, 2])
        for (const order of [0, 1] as const) near(evaluateStagedCurve(curve, second, order)[0]!, 0, 1e-10);
      near(evaluateStagedCurve(curve, 2.5)[0]!, change / 2, 1e-6);
    }
    assert.deepEqual(hinge.beyond, []);
    assert.deepEqual(body.beyond, []);
    const passing = lay(still, [
      { ...target(1, still, 0), through: [{ second: 0.5, pose: pose([change]) }] },
      target(2, pose([change]), 0),
    ]);
    near(evaluateStagedCurve(curveOf(passing), 0.5)[0]!, change, 1e-8);
  });

  test.each([1 + Number.EPSILON, 2 - Number.EPSILON])("a passage at %s leaves no space for a bend", (second) => {
    const result = AutoMovieKinematicsApproachLaying.lay(ask(pose([0]), [{
      ...target(2, pose([1]), 1), through: [{ second, pose: pose([0.5]) }],
    }], { start: 1 }));
    assert.deepEqual(result.success ? [] : result.errors.map(({ kind, segments }) => [kind, segments]), [
      ["undecided", ["targets", 0]],
    ]);
    const curve = curveOf(result.value);
    assert.ok(curve.coefficients.every(Number.isFinite));
    assert.ok(curve.times.every((time, i) => !i || time > curve.times[i - 1]!));
    for (const at of [1, 2]) {
      near(evaluateStagedCurve(curve, at)[0]!, at - 1, 1e-10);
      for (const order of [1, 2] as const) near(evaluateStagedCurve(curve, at, order)[0]!, 0, 1e-9);
    }
  });

  test.each([180, 360])("intermediate attitudes name the direction of a %i degree turn", (angle) => {
    const count = angle === 180 ? 2 : 3;
    const turn = (at: number, sign: number) => {
      const half = (angle * at * Math.PI) / (360 * count);
      return root(PLACE, { ...PLACE, y: sign * Math.sin(half), w: sign * Math.cos(half) });
    };
    for (const sign of [-1, 1]) {
      const laid = AutoMovieKinematicsApproachLaying.lay(ask(root(PLACE, UPRIGHT), [{
        ...target(count, turn(count, sign), 0),
        through: Array.from({ length: count - 1 }, (_, i) => ({ second: i + 1, pose: turn(i + 1, -sign) })),
      }], free));
      assert.deepEqual(laid.warnings ?? [], []);
      const attitude = acceptStaged(laid).pieces[0]!.attitude!;
      assert.ok(attitude.coefficients.every(Number.isFinite));
      for (let i = 0; i <= count; ++i) {
        const [, y, , w] = evaluateStagedCurve(attitude, i);
        const half = (angle * i * Math.PI) / (360 * count);
        near(y!, Math.sin(half), 1e-8);
        near(w!, Math.cos(half), 1e-8);
      }
      for (let i = 0; i <= 64; ++i) {
        const [, y, , w] = evaluateStagedCurve(attitude, count - 1 + i / 64);
        assert.ok(Math.hypot(y!, w!) > 0.1 && w! <= Math.SQRT1_2 + 1e-8);
      }
      for (const at of [0, count])
        for (const rate of evaluateStagedCurve(attitude, at, 1)) near(rate, 0, 1e-8);
    }
  });

  test("a root whose running curves are stated in a link sets off from its state with its speed", (): void => {
    const speed: IAutoMovieVector3 = { x: 0.5, y: 0, z: 0 };
    const first = lay(root(PLACE, UPRIGHT), [{ ...target(1, root({ x: 1, y: 0, z: 0 }, UPRIGHT), 0) }], free);
    const over = first.pieces.map((one) => ({ ...one, holder: 0 }));
    const answer = AutoMovieKinematicsApproachLaying.lay(ask(root(PLACE, UPRIGHT, speed), [target(1.5, root({ x: 2, y: 0, z: 0 }, UPRIGHT), 0.5)], { ...free, over, start: 0.5 }));
    assert.deepEqual(answer.success ? [] : answer.errors.map((one) => [one.kind, one.segments]), [["conflict", ["over"]]]);
    const place = answer.value.pieces[0]?.place ?? null;
    near(evaluateStagedCurve(place, 0.5, 1)[0] ?? 0, speed.x, 1e-9);
    near(evaluateStagedCurve(place, 1.5, 0)[0] ?? 0, 2, 1e-9);
  });

  test("a place takes the same way in any axes", (): void => {
    const places = [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0.5, z: 0 }, { x: -1, y: 1, z: 3 }];
    const turned = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: 0.6 * x - 0.8 * y, y: 0.8 * x + 0.6 * y, z });
    const [plain, other] = [(place: IAutoMovieVector3) => place, turned].map((turn) =>
      lay(root(turn(places[0] ?? PLACE), UPRIGHT), [
        target(1, root(turn(places[1] ?? PLACE), UPRIGHT), 0),
        target(1.6, root(turn(places[2] ?? PLACE), UPRIGHT, turn({ x: -3, y: 2, z: 1 })), 0.9, { share: null }),
      ], free).pieces[0]?.place);
    assert.ok(plain && other);
    for (let index = 0; index <= 32; index += 1) {
      const [x = 0, y = 0, z = 0] = evaluateStagedCurve(plain, index / 20, 0);
      const expected = turned({ x, y, z });
      evaluateStagedCurve(other, index / 20, 0).forEach((value, axis) => near(value, [expected.x, expected.y, expected.z][axis] ?? 0, 1e-9));
    }
  });

  test("a root turns the shorter way within half a degree of the even turn", (): void => {
    const half = Math.PI / 4;
    const laid = lay(root(PLACE, UPRIGHT), [target(1, root(PLACE, { x: 0, y: -Math.sin(half), z: 0, w: -Math.cos(half) }), 0)], free).pieces[0];
    const even = curveOf(lay(pose([0]), [target(1, pose([90]), 0)]));
    assert.ok(laid?.attitude);
    for (let index = 0; index <= 20; index += 1) {
      const [x = 1, y = 0, z = 1, w = 0] = evaluateStagedCurve(laid.attitude, index / 20, 0);
      near((Math.atan2(y, w) * 360) / Math.PI, evaluateStagedCurve(even, index / 20, 0)[0] ?? 0, 0.5);
      assert.ok(x === 0 && z === 0);
    }
  });

  test("a root turns evenly about one axis also up to half a turn", (): void => {
    const even = curveOf(lay(pose([0]), [target(1, pose([1]), 0)]));
    const [axis, square] = [{ x: 0.6, y: 0, z: 0.8 }, { x: -0.8, y: 0, z: 0.6 }];
    for (const [angle, sign, within] of [[120, 1, 0.05], [137.12, -1, 0.05], [170, 1, 0.05], [180, 1, 0.1], [180, -1, 0.1]] as const) {
      const half = (angle * Math.PI) / 360;
      const met = { x: sign * axis.x * Math.sin(half), y: 0, z: sign * axis.z * Math.sin(half), w: sign * Math.cos(half) };
      const answer = AutoMovieKinematicsApproachLaying.lay(ask(root(PLACE, UPRIGHT), [target(1, root(PLACE, met), 0)], free));
      assert.ok(answer.success);
      // Both signs name one attitude, and half a turn goes the same way for both.
      assert.deepEqual((answer.warnings ?? []).map((one) => one.kind), angle === 180 ? ["missing"] : []);
      const curve = answer.value.pieces[0]?.attitude;
      assert.ok(curve);
      for (let index = 0; index <= 40; index += 1) {
        const [x = 1, y = 1, z = 1, w = 0] = evaluateStagedCurve(curve, index / 40, 0);
        const turned = (Math.atan2(x * axis.x + z * axis.z, w) * 360) / Math.PI;
        near(turned, angle * (evaluateStagedCurve(even, index / 40, 0)[0] ?? 0), within);
        near(y, 0, 1e-12);
        near(x * square.x + z * square.z, 0, 1e-12);
      }
      const ends = [0, 1].flatMap((second) => ([1, 2] as const).flatMap((order) => evaluateStagedCurve(curve, second, order)));
      ends.slice(0, 4).concat(ends.slice(8, 12)).forEach((rate) => near(rate, 0, 1e-9));
    }
  });

  test("a root that its speed leads past its target is named with its place and its attitude", (): void => {
    const moving = (degreesPerSecond: number): IAutoMovieResolvedPose => ({
      bodies: [{
        body: 0, root: { position: PLACE, rotation: UPRIGHT }, values: new Float64Array(0), rates: null,
        velocity: { linear: { x: 3, y: 0, z: 0 }, angular: { x: 0, y: 0, z: degreesPerSecond } },
      }],
    });
    const targets = [target(1, root({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: AutoMovieGeometryMath.sin(0.1), w: AutoMovieGeometryMath.cos(0.1) }), 0)];
    // The target is 0.2 rad away. Only the faster spin of 2 rad/s carries it past that angle.
    const slow = lay(moving(2), targets, free);
    assert.deepEqual(slow.beyond.map((one) => [one.coordinate, one.target]), [["place", 0]]);
    const laid = lay(moving((2 * 180) / Math.PI), targets, free);
    assert.deepEqual(laid.beyond.map((one) => [one.coordinate, one.target]), [["place", 0], ["attitude", 0]]);
    const [place, attitude] = [laid.pieces[0]?.place, laid.pieces[0]?.attitude];
    assert.ok(place && attitude);
    const seconds = Array.from({ length: 1001 }, (_, index) => index / 1000);
    const furthest = Math.max(...seconds.map((second) => evaluateStagedCurve(place, second, 0)[0]!));
    near(laid.beyond[0]?.amount ?? 0, furthest - 1, 1e-5);
    const turned = Math.max(...seconds.map((second) => {
      const [, , z = 0, w = 0] = evaluateStagedCurve(attitude, second, 0);
      return (Math.atan2(z, w) * 360) / Math.PI;
    }));
    // The way back is read along the line between both attitudes, whose furthest second is not quite that of the angle.
    near(laid.beyond[1]?.amount ?? 0, turned - (0.2 * 180) / Math.PI, 0.2);
  });

  test("what never moves has a value and no curve", (): void => {
    const laid = lay(pose([4, 0]), [target(1, pose([4, 1]), 0)]);
    assert.equal(laid.pieces[0]?.coordinates[0], null);
    assert.equal(laid.pieces[0]?.still[0], 4);
    assert.ok(laid.pieces[0]?.coordinates[1] !== null);
    // Edit and restore parity against fresh lay.
    const edited = lay(pose([4, 0]), [target(1, pose([5, 1]), 0)]);
    assert.ok(edited.pieces[0]?.coordinates[0] !== null);
    const restored = lay(pose([4, 0]), [target(1, pose([4, 1]), 0)]);
    assert.deepEqual(restored, laid);
  });

  test("seconds that contradict each other are told with their target, and the rest is met", (): void => {
    const [one, two] = [target(1, pose([1]), 0), target(2, pose([2]), 1)];
    for (const [targets, kind, met] of [
      [[one, { ...two, second: 1 }], "conflict", [1]],
      [[target(1, pose([1]), -0.1)], "conflict", [1]],
      [[target(1, pose([1]), 1)], "conflict", [1]],
      [[target(1, pose([1]), 0, { share: 1.5 })], "range", [1]],
      [[target(1, pose([1]), 0, { peak: 0.9 })], "range", [1]],
      [[target(1, pose([1]), 0, { stop: 0 })], "range", [1]],
      [[{ ...one, time: { ...one.time, stop: 0.1 } }, two], "conflict", [1, 2]],
      [[{ ...one, through: [{ second: 1, pose: pose([0.5]) }] }], "conflict", [1]],
      [[{ ...one, beside: [{ body: 0, coordinate: 0, begin: 0.5, end: 0.5, peak: 0.5, change: 1 }] }], "conflict", [1]],
    ] as const) {
      const answer = AutoMovieKinematicsApproachLaying.lay(ask(pose([0]), targets));
      assert.deepEqual(answer.success ? [] : answer.errors.map((told) => told.kind), [kind]);
      assert.equal(answer.success ? "" : answer.errors[0]?.segments[0], "targets");
      met.forEach((value, index) => near(evaluateStagedCurve(curveOf(answer.value), index + 1, 0)[0] ?? 0, value, 1e-9));
    }
  });

  test("a body without a pose at the begin stands at its first target, and one without any gets no way", (): void => {
    const none: IAutoMovieResolvedPose = { bodies: [] };
    const unknowns = moving(pose([0]));
    const begun = AutoMovieKinematicsApproachLaying.lay(ask(none, [target(1, pose([2]), 0), target(2, pose([3]), 1)], unknowns));
    assert.ok(begun.success);
    assert.deepEqual((begun.warnings ?? []).map((one) => one.kind), ["missing"]);
    near(evaluateStagedCurve(curveOf(begun.value), 0.5, 0)[0] ?? 0, 2, 1e-12);
    near(evaluateStagedCurve(curveOf(begun.value), 2, 0)[0] ?? 0, 3, 1e-9);
    const absent = AutoMovieKinematicsApproachLaying.lay(ask(none, [target(1, none, 0)], unknowns));
    assert.ok(!absent.success);
    assert.deepEqual(absent.value.pieces, []);
    const stands = AutoMovieKinematicsApproachLaying.lay(ask(pose([4]), [target(1, none, 0)], unknowns));
    assert.ok(!stands.success);
    assert.equal(stands.value.pieces[0]?.still[0], 4);
  });
});

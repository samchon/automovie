import { AutoMovieGeometryMath, AutoMovieGeometryRandom, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAddition,
  IAutoMovieStagingInterval,
  IAutoMovieStagingManner,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { addLaws } from "../internal/motion-addition/addLaws";
import { constantPieces } from "../internal/motion-addition/constantPieces";
import { writeWave } from "../internal/motion-addition/writeWave";
import { acceptStaged } from "../internal/test/acceptStaged";
import { clockSeconds } from "../internal/test/clockSeconds";
import { drawCurve } from "../internal/test/drawCurve";
import { drawRig } from "../internal/test/drawRig";
import { evaluateStagedCurve } from "../internal/test/evaluateStagedCurve";
import { layAdditions } from "../internal/test/layAdditions";
import { readStaged } from "../internal/test/readStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { refuseStaged } from "../internal/test/refuseStaged";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { atMoment } from "../internal/test/trial/atMoment";
import { near } from "../internal/test/trial/near";
import { nearAll } from "../internal/test/trial/nearAll";
import { spanOf } from "../internal/test/trial/spanOf";
import { AutoMovieKinematicsMotionAddition } from "./AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

const evaluate = (curve: IAutoMovieStagedCurve, second: number): number => {
  const piece: number = Math.max(0, curve.times.subarray(0, -1).filter((time) => time <= second).length - 1);
  const u: number = second - (curve.times[piece] ?? 0);
  return [0, 1, 2, 3].reduce((sum, power) => sum + (curve.coefficients[4 * piece + power] ?? 0) * u ** power, 0);
};
const always: IAutoMovieStagingInterval = { type: "interval", from: { type: "instant", id: "start" }, to: null };
const wave = (id: string, amplitude: number, period: number): IAutoMovieStagingAddition => ({
  type: "addition", id, during: always, ramp: 0, law: { type: "wave", period, sines: [{ amplitude, phase: 0 }] },
  on: [{ type: "coordinate", coordinate: { body: "horse", of: "loin", axis: "flex" }, factor: 2 }],
});

describe("Additions over a movement", (): void => {
  /** Values of the first turn of the back at a second, over a body at rest for some seconds. */
  const add = (additions: readonly (IAutoMovieStagingAddition | IAutoMovieStagingManner)[], end: number): ((second: number) => number) => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...HORSE_TROTS_STAGING, end: { type: "instant", id: "stop" },
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "stop", at: { type: "second", second: end } },
        ...additions,
      ],
    }));
    const seconds = Float64Array.from(staging.moments, (moment, index) => (index === 0 ? 0 : moment.second ?? end));
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const numbers = Int32Array.from(staging.statements.flatMap((one, index) => (one.statement.type === "addition" || one.statement.type === "manner" ? [index] : [])));
    const { pieces } = acceptStaged(addLaws({
      staging, schedule, additions: numbers, follows: [], tolerance: { distance: 1e-4, angle: 1e-3, time: 1e-3 },
      pieces: staging.bodies.map((body, index) => ({
        body: index, interval: { start: 0, end }, holder: -1, place: null, attitude: null, coordinates: body.rig.coordinates.map(() => null),
        still: Float64Array.from(body.rig.coordinates, (one) => one.rest),
      })),
    }));
    const flex: number = (staging.bodies[1]?.rig.coordinates ?? []).findIndex((one) => one.of === "loin" && one.axis === "flex");
    // Only pieces to which something is added are given back. Without one the coordinate keeps its rest.
    const curve = pieces.find((one) => one.body === 1)?.coordinates[flex];
    const { rest } = staging.bodies[1]!.rig.coordinates[flex]!;
    return (second) => (curve ? evaluate(curve, second) : rest);
  };

  test("two waves sum up in either order", (): void => {
    const [first, second] = [wave("one", 1, 2), wave("two", 0.5, 0.7)];
    const [ahead, back] = [add([first, second], 4), add([second, first], 4)];
    for (const at of [0.3, 1.1, 2.6]) {
      const expected: number = 2 * Math.sin((2 * Math.PI * at) / 2) + Math.sin((2 * Math.PI * at) / 0.7);
      assert.ok(Math.abs(ahead(at) - expected) < 2e-3);
      assert.equal(ahead(at), back(at));
    }
  });

  test("noise depends on the second and the seed alone", (): void => {
    const noise = (seed: number): IAutoMovieStagingAddition => ({ ...wave("one", 1, 1), law: { type: "noise", seed, frequency: 1.5, parts: 3 } });
    const [short, long, other] = [add([noise(4)], 2), add([noise(4)], 5), add([noise(5)], 2)];
    for (const at of [0.4, 0.9, 1.7]) {
      assert.ok(Math.abs(short(at) - long(at)) < 2e-3);
      assert.ok(Math.abs(short(at)) <= 2 + 1e-3);
    }
    assert.ok(Math.abs(short(0.9) - other(0.9)) > 1e-3);
  });

  test("a ramp starts from nothing", (): void => {
    const value = add([{ ...wave("one", 1, 0.5), ramp: 1 }], 4);
    assert.ok(Math.abs(value(0)) < 1e-9);
    assert.ok(Math.abs(value(4)) < 1e-6);
    assert.ok(Math.abs(value(2.125) - 2) < 2e-3);
  });

  test("a spread follows its seed and is nothing at a spread of 0", (): void => {
    const drawn = (seed: number, free: number): IAutoMovieStagingManner => ({ type: "manner", id: "loose", body: "horse", during: always, shift: { free }, seed });
    const [one, same, other, none] = [add([drawn(4, 1)], 3), add([drawn(4, 1)], 3), add([drawn(5, 1)], 3), add([drawn(4, 0)], 3)];
    const seconds: readonly number[] = [0.2, 1.1, 2.7];
    for (const at of seconds) assert.equal(one(at), same(at));
    assert.ok(seconds.some((at) => Math.abs(one(at) - other(at)) > 1e-6));
    for (const at of seconds) assert.ok(none(at) === 0);
  });

  test("a decay follows its formula", (): void => {
    const value = add([{ ...wave("one", 1, 1), law: { type: "decay", from: { type: "instant", id: "start" }, frequency: 2, damping: 0.2, start: "speed" } }], 3);
    const [w, damped] = [4 * Math.PI, 4 * Math.PI * Math.sqrt(1 - 0.04)];
    for (const at of [0.1, 0.4, 1])
      assert.ok(Math.abs(value(at) - (2 * Math.exp(-0.2 * w * at) * Math.sin(damped * at)) / damped) < 2e-3);
  });
});

describe("Laws over a chain of hinges", (): void => {
  type Addition = IAutoMovieStagingAddition;
  /** Greatest error that `layAdditions` allows a turn, degrees. */
  const ERROR: number = 1e-3;
  const at = (id: string): IAutoMovieInstantReference => ({ type: "instant", id });
  const during = (from: string, to: string | null = null): IAutoMovieStagingInterval => ({ type: "interval", from: at(from), to: to === null ? null : at(to) });
  const on = (link: number, factor: number = 1, delay: number = 0): Addition["on"][number] =>
    ({ type: "coordinate", coordinate: { body: "drawn", of: `j${link}`, axis: "turn" }, factor, delay });
  const lay = (id: string, law: Addition["law"], targets: Addition["on"], more: Partial<Addition> = {}): Addition =>
    ({ type: "addition", id, during: during("start"), ramp: 0, law, on: targets, ...more });
  const sine = (period: number, amplitude: number = 1, phase: number = 0): Addition["law"] => ({ type: "wave", period, sines: [{ amplitude, phase }] });
  const every = (from: number, to: number, count: number): readonly number[] => Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);
  const read = (curve: IAutoMovieStagedCurve, second: number, order: 0 | 1 | 2 = 0): number => evaluateStagedCurve(curve, second, order)[0]!;
  const miss = (curve: IAutoMovieStagedCurve, expected: (second: number) => number, seconds: readonly number[]): number =>
    seconds.reduce((most, second) => Math.max(most, Math.abs(read(curve, second) - expected(second))), 0);
  /** Greatest jump of a value, a rate or half an acceleration at the knots within a curve. */
  const jump = ({ times, coefficients }: IAutoMovieStagedCurve, order: 0 | 1 | 2): number => {
    let most: number = 0;
    for (let piece: number = 0; piece < times.length - 2; ++piece) {
      const u: number = times[piece + 1]! - times[piece]!;
      const [a, b, c, d] = coefficients.subarray(4 * piece, 4 * piece + 4);
      const before: number = order === 0 ? a! + u * (b! + u * (c! + u * d!)) : order === 1 ? b! + u * (2 * c! + 3 * u * d!) : c! + 3 * u * d!;
      most = Math.max(most, Math.abs(before - coefficients[4 * (piece + 1) + order]!));
    }
    return most;
  };
  const prepareDraw = (seed: number): (() => number) => {
    let count: number = 0;
    return () => AutoMovieGeometryMath.seededValue(seed, count++);
  };
  const smooth = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const warned = (answer: IAutoMovieStagingResult<unknown, unknown>): readonly string[] => (answer.success ? (answer.warnings ?? []).map((one) => one.kind) : assert.fail());

  test("ten additions give equal bytes in every order", (): void => {
    const draw = prepareDraw(71);
    const all: readonly Addition[] = Array.from({ length: 10 }, (_, index) => {
      const laws: readonly Addition["law"][] = [
        { type: "wave", period: 0.3 + 2 * draw(), sines: [{ amplitude: draw(), phase: draw() }, { amplitude: draw(), phase: draw() }] },
        { type: "noise", seed: index, frequency: 0.5 + 2 * draw(), parts: 1 + (index % 3) },
        { type: "keys", curve: { keys: [{ at: at("start"), value: draw() }, { at: at("middle"), value: draw(), rate: draw() }, { at: at("late"), value: draw() }] } },
        { type: "decay", from: at("middle"), frequency: 1 + draw(), damping: draw(), start: "displacement" },
      ];
      return lay(`law-${index}`, laws[index % 4]!, [on(1, 10 * draw() - 5)], { ramp: draw(), size: 1 + draw() });
    });
    const ask = (additions: readonly Addition[]): IAutoMovieStagedCurve => layAdditions({
      rig: drawRig([-1, 0]), end: 4, additions, instants: { middle: 1.3, late: 2.9 }, below: { 0: drawCurve(prepareDraw(5), "scalar", [0, 1.1, 2.2, 4]) },
    }).curveOf(0);
    const first: IAutoMovieStagedCurve = ask(all);
    for (let round: number = 1; round <= 20; ++round) {
      const order = all.map((one, index) => ({ one, key: AutoMovieGeometryMath.seededValue(round, index) })).sort((a, b) => a.key - b.key).map(({ one }) => one);
      const other: IAutoMovieStagedCurve = ask(order);
      assert.deepEqual(other.times, first.times);
      assert.deepEqual(other.coefficients, first.coefficients);
    }
  });

  test("keys with rates are the cubic through them, and stay beyond them", (): void => {
    const law = (second: number): number => 2 - 3 * second + second * second * second;
    const rate = (second: number): number => 3 * second * second - 3;
    const seconds: readonly number[] = [0.5, 1.25, 3];
    const curve = layAdditions({
      rig: drawRig([-1, 0]), end: 4, instants: { a: 0.5, b: 1.25, c: 3 },
      additions: [lay("keyed", { type: "keys", curve: { keys: ["a", "b", "c"].map((id, index) => ({ at: at(id), value: law(seconds[index]!), rate: rate(seconds[index]!) })) } }, [on(1)])],
    }).curveOf(0);
    assert.ok(miss(curve, (second) => law(Math.min(3, Math.max(0.5, second))), every(0, 4, 1000)) < 1e-11);
  });

  const waveSpans = [[0.1, 10], [2, 3], [20, 1]] as const;
  const rateError = (curve: IAutoMovieStagedCurve, omega: number, amplitude: number, end: number): number =>
    every(0, end, 2000).reduce((most, second) =>
      Math.max(most, Math.abs(read(curve, second, 1) / omega - amplitude * Math.cos(omega * second))), 0);

  test("a value-only wave uses exactly the pieces required by its fourth derivative", (): void => {
    for (const [frequency, end] of waveSpans)
      for (const amplitude of [0.01, 1, 100]) {
        const curve = writeWave([{ amplitude, phase: 0 }], constantPieces(1 / frequency, 0, end), ERROR);
        assert.ok(typeof curve === "object" && "times" in curve);
        const omega: number = 2 * Math.PI * frequency;
        assert.ok(miss(curve, (second) => amplitude * Math.sin(omega * second), every(0, end, 2000)) <= ERROR * (1 + 1e-6));
        assert.equal(curve.times.length - 1, Math.max(1, Math.ceil(end / ((384 * ERROR) / (amplitude * omega ** 4)) ** 0.25)));
        // Eight cubics meet the value bound for a unit sine, but miss its slope between knots.
        if (amplitude === 1 && frequency * end === 1) assert.ok(rateError(curve, omega, amplitude, end) > ERROR);
      }
  });

  test("a wave stays within its error and has the pieces of its bound", (): void => {
    for (const [frequency, end] of waveSpans)
      for (const amplitude of [0.01, 1, 100]) {
        const curve = layAdditions({ rig: drawRig([-1, 0]), end, additions: [lay("wave", sine(1 / frequency, amplitude), [on(1)])] }).curveOf(0);
        const omega: number = 2 * Math.PI * frequency;
        assert.ok(miss(curve, (second) => amplitude * Math.sin(omega * second), every(0, end, 2000)) <= ERROR * (1 + 1e-6));
        assert.ok(rateError(curve, omega, amplitude, end) <= ERROR);
        // A staged addition supplies both value and rate. For phase width h the
        // Hermite bounds are A h⁴ / 384 and A h³ / 81 per radian respectively.
        const values = Math.ceil(omega * end * Math.sqrt(Math.sqrt(amplitude / (384 * ERROR))));
        const rates = Math.ceil(omega * end * Math.cbrt(amplitude / (81 * ERROR)));
        // Only the 20-cycle, 100-degree case stores one cycle of this matrix.
        const passes = frequency === 20 && amplitude === 100 ? 20 : 1;
        assert.equal(curve.repeats?.count ?? 1, passes);
        assert.equal(curve.times.length - 1, Math.ceil(Math.max(1, values, rates) / passes));
      }
  });

  test("a swing stays within its error at every damping", (): void => {
    /** The free swing of `x'' + 2 d w x' + w^2 x = 0` in closed form. */
    const swings = (omega: number, damping: number, value: number, rate: number) => (second: number): number => {
      const pushed: number = rate + damping * omega * value;
      const turn: number = omega * Math.sqrt(Math.abs(1 - damping * damping));
      const [even, odd] = damping === 1
        ? [1, second]
        : damping < 1
          ? [Math.cos(turn * second), Math.sin(turn * second) / turn]
          : [Math.cosh(turn * second), Math.sinh(turn * second) / turn];
      return Math.exp(-damping * omega * second) * (value * even + pushed * odd);
    };
    for (const damping of [0.01, 0.3, 0.5, Math.SQRT1_2, 1, 1.6, 3])
      for (const [frequency, end] of [[0.1, 10], [2, 6], [20, 1]] as const)
        for (const size of [0.1, 30])
          for (const start of ["displacement", "speed"] as const) {
            const omega: number = 2 * Math.PI * frequency;
            const factor: number = start === "speed" ? size * omega : size;
            const curve = layAdditions({
              rig: drawRig([-1, 0]), end, additions: [lay("swing", { type: "decay", from: at("start"), frequency, damping, start }, [on(1, factor)])],
            }).curveOf(0);
            const exact = start === "speed" ? swings(omega, damping, 0, factor) : swings(omega, damping, factor, 0);
            assert.ok(miss(curve, exact, every(0, end, 1500)) <= ERROR * (1 + 1e-6), `${damping} ${frequency} ${size} ${start}`);
          }
  });

  test("a wave keeps its phase while its period changes", (): void => {
    const end: number = 3;
    const curve = layAdditions({
      rig: drawRig([-1, 0]), end, instants: { stop: end },
      additions: [lay("wave", { type: "wave", period: { keys: [{ at: at("start"), value: 2 }, { at: at("stop"), value: 0.5 }] }, sines: [{ amplitude: 5, phase: 0.1 }] }, [on(1)])],
    }).curveOf(0);
    const steps: number = 1e5;
    let phase: number = 0;
    for (let step: number = 1; step <= steps; ++step) {
      phase += end / steps / (2 - 1.5 * smooth((step - 0.5) / steps));
      if (step % 100 === 0) assert.ok(Math.abs(read(curve, (end * step) / steps) - 5 * Math.sin(2 * Math.PI * (phase + 0.1))) <= ERROR * 1.001);
    }
    assert.ok(jump(curve, 0) < 1e-11);
    assert.ok(jump(curve, 1) < 1e-9);
  });

  test("noise is smooth, stays within 1 and differs from seed to seed", (): void => {
    for (const parts of [1, 3, 6]) {
      const end: number = 6000;
      const curves = [3, 4].map((seed) => layAdditions({ rig: drawRig([-1, 0]), end, additions: [lay("noise", { type: "noise", seed, frequency: 1.5, parts }, [on(1)])] }).curveOf(0));
      const values: readonly (readonly number[])[] = curves.map(({ times, coefficients }) => Array.from({ length: times.length - 1 }, (_, piece) => coefficients[4 * piece]!));
      const square = (a: readonly number[], b: readonly number[]): number => a.reduce((sum, one, index) => sum + one * b[index]!, 0) / a.length;
      const [first, second] = [values[0]!, values[1]!];
      assert.ok(values.flat().every((one) => Math.abs(one) <= 1));
      assert.ok(Math.abs(square(first, second)) / Math.sqrt(square(first, first) * square(second, second)) < 0.05);
      for (const curve of curves) for (const order of [0, 1, 2] as const) assert.ok(jump(curve, order) < 1e-7);
    }
    // Numbers that lie evenly in [-1, 1) have the variance 1/3, and the squares of the four weights sum to 151/315 over a step.
    const long = layAdditions({ rig: drawRig([-1, 0]), end: 16000, additions: [lay("noise", { type: "noise", seed: 9, frequency: 1.5, parts: 1 }, [on(1)])] }).curveOf(0);
    const samples: readonly number[] = Array.from({ length: long.times.length - 1 }, (_, piece) => {
      const [a, b, c, d] = long.coefficients.subarray(4 * piece, 4 * piece + 4);
      const u: number = ((piece * 0.618034) % 1) * (long.times[piece + 1]! - long.times[piece]!);
      return a! + u * (b! + u * (c! + u * d!));
    });
    assert.ok(Math.abs(samples.reduce((sum, one) => sum + one * one, 0) / samples.length - 151 / 945) < 0.01);
  });

  test("a wave along a chain has the same shape one joint further after each delay", (): void => {
    const [period, joints] = [0.9, 12];
    const { curveOf } = layAdditions({
      rig: drawRig(Array.from({ length: joints + 1 }, (_, link) => link - 1)), end: 3,
      additions: [lay("wave", sine(period, 8), Array.from({ length: joints }, (_, index) => on(index + 1, 1, (index * period) / joints)))],
    });
    for (const second of every(period, 2.9, 50))
      for (let joint: number = 1; joint < joints; ++joint)
        assert.ok(Math.abs(read(curveOf(joint), second + period / joints) - read(curveOf(joint - 1), second)) < 1e-9);
  });

  test("a trailing joint reads the finished movement of the one ahead", (): void => {
    const [a, b, c] = [1, 2, 3].map((seed) => drawCurve(prepareDraw(seed), "scalar", [0, 0.8, 2.1, 3]));
    const { curveOf } = layAdditions({
      rig: drawRig([-1, 0, 1, 2]), end: 3, below: { 0: a!, 1: b!, 2: c! },
      additions: [
        lay("last", { type: "lag", of: { body: "drawn", of: "j2", axis: "turn" }, delay: 0.2 }, [on(1)]),
        lay("next", { type: "lag", of: { body: "drawn", of: "j3", axis: "turn" }, delay: 0.3 }, [on(2)]),
      ],
    });
    const trail = (ahead: (second: number) => number, own: IAutoMovieStagedCurve, delay: number) => (second: number): number =>
      read(own, second) + ahead(Math.max(0, second - delay)) - ahead(second);
    const next = trail((second) => read(c!, second), b!, 0.3);
    assert.ok(miss(curveOf(1), next, every(0, 3, 1000)) < 1e-9);
    assert.ok(miss(curveOf(0), trail(next, a!, 0.2), every(0, 3, 1000)) < 1e-9);
  });

  test("a joint that stops at once swings on by the speed that it had", (): void => {
    const [speed, omega, damping] = [60, 4 * Math.PI, 0.3];
    const below: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1, 4), coefficients: Float64Array.of(0, speed, 0, 0, speed, 0, 0, 0) };
    const swing: Addition = lay("overshoot", { type: "decay", from: at("stop"), frequency: 2, damping, start: "motion" }, [on(1)]);
    const { answer, curveOf } = layAdditions({ rig: drawRig([-1, 0]), end: 4, instants: { stop: 1 }, below: { 0: below }, additions: [swing] });
    const peak: number = every(1, 1.5, 5000).reduce((most, second) => Math.max(most, read(curveOf(0), second) - speed), 0);
    const root: number = Math.sqrt(1 - damping * damping);
    assert.ok(Math.abs(peak - (speed / omega) * Math.exp((-damping * Math.acos(damping)) / root)) <= ERROR);
    assert.ok(jump(curveOf(0), 1) < 1e-6);
    assert.deepEqual(warned(answer), []);
    assert.deepEqual(warned(layAdditions({ rig: drawRig([-1, 0]), end: 4, instants: { stop: 1 }, additions: [swing] }).answer), ["conflict"]);
  });

  test("a size, a measure and a ramp scale a law together", (): void => {
    const values: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 4), coefficients: Float64Array.of(0, 1, 0, 0) };
    const scaled: Addition = lay("scaled", sine(0.9, 3), [on(1)], {
      ramp: 1, size: { keys: [{ at: at("start"), value: 1 }, { at: at("stop"), value: 3 }] },
      follows: { measure: { type: "coordinate", coordinate: { body: "drawn", of: "j1", axis: "turn" } }, factors: [{ at: 1, factor: 0.5 }, { at: 3, factor: 2 }] },
    });
    const asked = { rig: drawRig([-1, 0]), end: 4, instants: { stop: 4 }, additions: [scaled] };
    const curve = layAdditions({ ...asked, follows: [{ addition: 0, values }] }).curveOf(0);
    const expected = (second: number): number => 3 * Math.sin((2 * Math.PI * second) / 0.9) * (1 + 2 * smooth(second / 4))
      * (0.5 + 0.75 * Math.min(2, Math.max(0, second - 1))) * smooth(second) * smooth(4 - second);
    assert.ok(miss(curve, expected, every(0, 4, 3000)) <= ERROR * (1 + 1e-6));
    const unmeasured = layAdditions(asked);
    assert.deepEqual(warned(unmeasured.answer), ["missing"]);
    const missing = layAdditions({ ...asked, additions: [scaled, { ...scaled, id: "later" }] });
    assert.equal(missing.answer.success, true);
    assert.deepEqual(missing.answer.warnings?.map(({ kind, severity, segments }) => [kind, severity, segments]), [
      ["missing", "warning", ["statements", 2, "follows"]],
      ["missing", "warning", ["statements", 3, "follows"]],
    ]);
    assert.deepEqual(unmeasured.curveOf(0), layAdditions({ ...asked, additions: [{ ...scaled, follows: undefined }] }).curveOf(0));
  });

  test("a factor may be wrong by the tolerance over the greatest movement that it scales", (): void => {
    const follows = { measure: { type: "coordinate", coordinate: { body: "drawn", of: "j1", axis: "turn" } }, factors: [{ at: 0, factor: 0.5 }, { at: 1, factor: -2 }] } as const;
    const shaken: Addition["on"][number] = { type: "frame", frame: { type: "world" }, in: { type: "world" }, move: { x: 0, y: 0.06, z: -0.08 } };
    // One degree at a law of 1, then 5 degrees, then a tenth of a metre: the greatest one of its targets counts.
    const laid = layAdditions({
      rig: drawRig([-1, 0, 1]), end: 3,
      additions: [
        lay("one", sine(1, 3), [on(1)], { follows }), lay("without", sine(1, 3), [on(1)]),
        lay("two", sine(1, 3), [on(1), on(2, 5)], { follows }), lay("frame", sine(1), [shaken], { follows }),
        lay("nothing", sine(1, 0), [on(1)], { follows }),
      ],
    }).tolerate();
    assert.deepEqual(laid.map(({ addition }) => addition), [0, 2, 3, 4]);
    for (const [index, expected] of [ERROR / 3, ERROR / 15, 1e-4 / 0.1].entries())
      assert.ok(Math.abs(laid[index]!.factor / expected - 1) < 0.01, `${laid[index]!.factor} of ${expected}`);
    assert.equal(laid[3]!.factor, Infinity);
  });

  test("tolerate covers lag, decay, keys and frame targets across unrelated rigs with closed-form non-trailing work", (): void => {
    const follows = { measure: { type: "coordinate", coordinate: { body: "drawn", of: "j1", axis: "turn" } }, factors: [{ at: 0, factor: 1 }, { at: 1, factor: 2 }] } as const;
    const below: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times: Float64Array.of(0, 1, 3), coefficients: Float64Array.of(0, 30, 0, 0, 30, 0, 0, 0) };
    const result = layAdditions({
      rig: drawRig([-1, 0, 1]),
      end: 3,
      instants: { stop: 1, mid: 1.5 },
      below: { 0: below },
      additions: [
        lay("keyed", { type: "keys", curve: { keys: [{ at: at("start"), value: 0 }, { at: at("mid"), value: 4 }, { at: at("stop"), value: 2 }] } }, [on(1)], { follows }),
        lay("decay-disp", { type: "decay", from: at("start"), frequency: 2, damping: 0.3, start: "displacement" }, [on(1, 5)], { follows }),
        lay("trail", { type: "lag", of: { body: "drawn", of: "j1", axis: "turn" }, delay: 0.2 }, [on(2)], { follows }),
      ],
    }).tolerate();
    assert.deepEqual(result.map(({ addition }) => addition), [0, 1, 2]);
    // keyed peak = 4 deg -> ERROR / 4; decay-disp peak = 5 deg -> ERROR / 5.
    assert.ok(Math.abs(result[0]!.factor / (ERROR / 4) - 1) < 0.01, `${result[0]!.factor}`);
    assert.ok(Math.abs(result[1]!.factor / (ERROR / 5) - 1) < 0.01, `${result[1]!.factor}`);
    // lag trailing curve produces a finite positive bound from the leader's motion.
    assert.ok(Number.isFinite(result[2]!.factor) && result[2]!.factor > 0, `${result[2]!.factor}`);

    // decay with start: "motion" on a resolved moving link frame uses frameMotion linear/angular velocity.
    const { staging: baseStaging, schedule } = relateBodies({
      bodies: [{ rig: drawRig([-1, 0, 1]) }],
      relations: [],
      instants: { start: 0, stop: 1 },
      end: 3,
    });
    const rig = baseStaging.bodies[0]!.rig;
    const stopMoment = baseStaging.statements.find(({ address }) => address.path[0] === "stop")!.from;
    const decayMotion = lay(
      "decay-motion",
      { type: "decay", from: at("stop"), frequency: 2, damping: 0.3, start: "motion" },
      [{ type: "frame", frame: { type: "body", body: "drawn", frame: "l2" }, in: { type: "world" }, move: { x: 0.05, y: 0.05, z: 0.05 } }],
      { follows },
    );
    const identity = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const worldFrame: IAutoMovieResolvedFrameFixed = { type: "fixed", body: -1, link: -1, site: -1, transform: identity };
    const link2Frame: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 0, link: 2, site: -1, transform: identity };
    const stmtIndex = baseStaging.statements.length;
    const framed = AutoMovieKinematicsMotionAddition.tolerate({
      staging: {
        ...baseStaging,
        statements: [
          ...baseStaging.statements,
          {
            address: { path: ["decay-motion"], passes: [] },
            location: decayMotion.location,
            from: 0,
            to: 1,
            cuts: new Int32Array(0),
            sets: [],
            statements: new Int32Array(0),
            rank: null,
            statement: decayMotion as IAutoMovieResolvedStatement["statement"],
            bodies: new Int32Array(0),
            moments: Int32Array.of(0, 1, stopMoment),
            frames: [link2Frame, worldFrame],
            coordinates: [],
          },
        ],
      },
      schedule,
      pieces: [{
        body: 0,
        interval: { start: 0, end: 3 },
        holder: -1,
        place: { kind: "place", width: 3, times: Float64Array.of(0, 3), coefficients: new Float64Array(12) },
        attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 3), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
        coordinates: rig.coordinates.map((_, c) => (c === 0 ? below : null)),
        still: Float64Array.from(rig.coordinates, ({ rest }) => rest),
      }],
      additions: Int32Array.of(stmtIndex),
      tolerance: { distance: 1e-4, angle: 1e-3, time: 1e-3 },
    });
    assert.equal(framed.length, 1);
    assert.ok(Number.isFinite(framed[0]!.factor) && framed[0]!.factor > 0, `${framed[0]!.factor}`);

    // Work-count & edit/restore parity: non-trailing tolerate skips unrelated additions and scales with target weight edits.
    const unrelatedAddition = lay("unrelated", sine(0.3, 12), [on(2)]);
    let unrelatedLawReads: number = 0;
    const spiedUnrelated: Addition = new Proxy(unrelatedAddition, {
      get(target, prop, receiver) {
        if (prop === "law") ++unrelatedLawReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const closedOnly = layAdditions({
      rig: drawRig([-1, 0, 1]),
      end: 3,
      instants: { stop: 1 },
      additions: [lay("w", sine(1, 3), [on(1)], { follows }), spiedUnrelated],
    });
    const closedBefore: number = unrelatedLawReads;
    const tolA = closedOnly.tolerate();
    // tolerate() never inspects the law of an unrelated non-following addition when no trailing lag needs it.
    assert.equal(unrelatedLawReads, closedBefore);
    // Doubling target weight halves allowed factor tolerance; restoring returns exact initial value.
    const tolDouble = layAdditions({
      rig: drawRig([-1, 0, 1]),
      end: 3,
      instants: { stop: 1 },
      additions: [lay("w", sine(1, 3), [on(1, 2)], { follows })],
    }).tolerate();
    assert.ok(Math.abs(tolDouble[0]!.factor / tolA[0]!.factor - 0.5) < 1e-12);
    const tolRestored = layAdditions({
      rig: drawRig([-1, 0, 1]),
      end: 3,
      instants: { stop: 1 },
      additions: [lay("w", sine(1, 3), [on(1)], { follows })],
    }).tolerate();
    assert.deepEqual(tolRestored, tolA);
  });

  test("a frame gets its shift and its turn over time, and no coordinate changes", (): void => {
    const { answer } = layAdditions({
      rig: drawRig([-1, 0]), end: 2,
      additions: [lay("shaken", sine(0.7), [{ type: "frame", frame: { type: "world" }, in: { type: "world" }, move: { x: 0, y: 0.02, z: -0.01 }, turn: { x: 3, y: 0, z: 0 } }])],
    });
    const { frames, pieces } = acceptStaged(answer);
    assert.equal(pieces.length, 0);
    assert.equal(frames.length, 1);
    for (const second of every(0, 2, 500)) {
      const law: number = Math.sin((2 * Math.PI * second) / 0.7);
      const [x, y, z] = evaluateStagedCurve(frames[0]!.move, second);
      assert.ok(Math.abs(x!) === 0);
      assert.ok(Math.hypot(y! - 0.02 * law, z! + 0.01 * law) <= 1.001e-4);
      assert.ok(Math.abs(evaluateStagedCurve(frames[0]!.turn, second)[0]! - 3 * law) <= ERROR * 1.001);
    }
  });

  test("a frame that swings on by its own speed is handed on for a speed of 1", (): void => {
    const [omega, damping, along] = [4 * Math.PI, 0.3, 0.5];
    const ask = (stop: number) => layAdditions({
      rig: drawRig([-1, 0]), end: 4, instants: { stop },
      additions: [lay("overshoot", { type: "decay", from: at("stop"), frequency: 2, damping, start: "motion" }, [{ type: "frame", frame: { type: "world" }, in: { type: "world" }, move: { x: 0, y: along, z: 0 } }])],
    });
    const { answer } = ask(1);
    const { frames } = acceptStaged(answer);
    assert.deepEqual(warned(answer), []);
    assert.deepEqual(frames.map(({ target, moving }) => [target, moving]), [[0, 1]]);
    const root: number = omega * Math.sqrt(1 - damping * damping);
    for (const second of every(0, 4, 1000)) {
      const since: number = Math.max(0, second - 1);
      const swing: number = (Math.exp(-damping * omega * since) * Math.sin(root * since)) / root;
      assert.ok(Math.abs(evaluateStagedCurve(frames[0]!.move, second)[1]! - along * swing) <= (along * 1.001e-3) / omega);
    }
    const never = ask(clockSeconds(0, 4, null)[2]!).answer;
    assert.deepEqual(acceptStaged(never).frames, []);
    assert.deepEqual(warned(never), []);
  });

  test("an addition that cannot be laid costs itself alone, and is told", (): void => {
    const lag = (id: string, own: number, ahead: number): Addition => lay(id, { type: "lag", of: { body: "drawn", of: `j${ahead}`, axis: "turn" }, delay: 0.1 }, [on(own)]);
    const stops: Addition["law"] = { type: "wave", period: { keys: [{ at: at("start"), value: 1 }, { at: at("stop"), value: 0 }] }, sines: [{ amplitude: 1, phase: 0 }] };
    const silent: Addition["law"] = { type: "keys", curve: { keys: [{ at: at("never"), value: 1 }] } };
    /** What stays, what is left out, the kind that tells it, and the seconds. */
    const cases: readonly (readonly [kept: readonly Addition[], bad: Addition, kind: string, end: number])[] = [
      [[lag("a", 1, 2), lag("b", 2, 3)], lag("c", 3, 1), "cycle", 2],
      [[lay("wave", sine(0.7), [on(1), on(2)])], lag("alone", 1, 1), "cycle", 2],
      [[lay("wave", sine(0.7), [on(1), on(2)])], lay("stops", stops, [on(1)]), "range", 2],
      [[lay("wave", sine(0.7), [on(1), on(2)])], lay("silent", silent, [on(1)]), "missing", 2],
      [[lay("wave", sine(300), [on(1), on(2)])], lay("fast", sine(0.001, 100), [on(1)]), "range", 1000],
    ];
    for (const [kept, bad, kind, end] of cases) {
      const ask = (additions: readonly Addition[]): layAdditions.ILaid =>
        layAdditions({ rig: drawRig([-1, 0, 1, 2]), end, additions, instants: { stop: end, never: clockSeconds(0, end, null)[2]! }, below: { 2: drawCurve(prepareDraw(3), "scalar", [0, end]) } });
      const [mixed, plain] = [ask([...kept, bad]), ask(kept)];
      const told = refuseStaged(mixed.answer);
      assert.deepEqual(told.map((one) => one.kind), [kind]);
      assert.ok(told[0]!.reason.includes("left out"));
      // What shows only while it is written has taken its share of the error before.
      for (const joint of [0, 1])
        if (kind !== "range") assert.deepEqual(mixed.curveOf(joint), plain.curveOf(joint));
        else assert.ok(miss(mixed.curveOf(joint), (second) => read(plain.curveOf(joint), second), every(0, end, 500)) <= 2 * ERROR);
    }
  });

  test("a wave that a curve cannot hold as finely as asked is laid as finely as it fits", (): void => {
    const [frequency, end, amplitude] = [50, 1000, 100];
    const { answer, curveOf } = layAdditions({ rig: drawRig([-1, 0]), end, additions: [lay("quick", sine(1 / frequency, amplitude), [on(1)])] });
    assert.deepEqual(refuseStaged(answer).map((one) => one.kind), ["range"]);
    const curve: IAutoMovieStagedCurve = curveOf(0);
    assert.ok(curve.times.length - 1 <= 1e6);
    assert.ok(miss(curve, (second) => amplitude * Math.sin(2 * Math.PI * ((frequency * second) % 1)), every(0, end, 3000)) <= 16 * ERROR * 1.001);
  });

  test("a channel that tells no tolerance takes a thousandth of the addition, at any size", (): void => {
    const rig: IAutoMovieRig = { ...drawRig([-1, 0]), channels: [{ id: "glow", unit: "1", range: null, rest: 0 }] };
    for (const factor of [1e-3, 1, 1e3]) {
      const { answer, curveOf } = layAdditions({ rig, end: 2, additions: [lay("glow", sine(1), [{ type: "coordinate", coordinate: { body: "drawn", of: "glow" }, factor }])] });
      assert.deepEqual(warned(answer), ["missing"]);
      assert.ok(miss(curveOf(1), (second) => factor * Math.sin(2 * Math.PI * second), every(0, 2, 500)) <= 1e-3 * factor * 1.001);
    }
  });

  test("what each addition adds by itself sums up to the movement", (): void => {
    const below: IAutoMovieStagedCurve = drawCurve(prepareDraw(12), "scalar", [0, 1.4, 3]);
    const additions: readonly Addition[] = [
      lay("wave", sine(0.8, 4), [on(1), on(2, -0.5, 0.2)]),
      lay("noise", { type: "noise", seed: 5, frequency: 2, parts: 2 }, [on(1, 2)], { ramp: 0.5 }),
      lay("trail", { type: "lag", of: { body: "drawn", of: "j1", axis: "turn" }, delay: 0.15 }, [on(2)], { during: during("late") }),
    ];
    const { answer, curveOf } = layAdditions({ rig: drawRig([-1, 0, 1]), end: 3, additions, instants: { late: 1 }, below: { 0: below } });
    const { parts } = acceptStaged(answer);
    assert.deepEqual(parts.map(({ coordinate }) => coordinate).sort(), [0, 0, 1, 1]);
    for (const [coordinate, base] of [[0, (second: number) => read(below, second)], [1, () => 0]] as const)
      for (const second of every(0.01, 2.99, 300)) {
        const own = parts.filter((one) => one.coordinate === coordinate && one.curve.times[0]! <= second && one.curve.times.at(-1)! >= second);
        const sum: number = own.reduce((total, one) => total + read(one.curve, second), base(second));
        assert.ok(Math.abs(sum - read(curveOf(coordinate), second)) < 1e-9);
      }
    const trail = parts.find(({ statement }) => statement === Math.max(...parts.map((one) => one.statement)))!;
    assert.equal(trail.curve.times[0], 1);
    for (const second of every(1.2, 2.9, 50))
      assert.ok(Math.abs(read(trail.curve, second) - read(curveOf(0), second - 0.15) + read(curveOf(0), second)) < 1e-9);
  });

  test("an addition that begins with a jump within the movement is told", (): void => {
    const ask = (ramp: number): readonly string[] => warned(layAdditions({
      rig: drawRig([-1, 0]), end: 3, instants: { late: 1 }, additions: [lay("late", sine(1, 2, 0.25), [on(1)], { during: during("late"), ramp })],
    }).answer);
    assert.deepEqual(ask(0), ["conflict"]);
    assert.deepEqual(ask(0.5), []);
  });

  test("other names change no curve", (): void => {
    const rig: IAutoMovieRig = drawRig([-1, 0, 1]);
    const other: IAutoMovieRig = {
      ...rig, id: "other", links: rig.links.map((one) => ({ ...one, id: `part-${one.id}` })),
      joints: (rig.joints ?? []).map((one) => ({ ...one, id: `bend-${one.id}`, parent: `part-${one.parent}`, child: `part-${one.child}` })),
    };
    const ask = (own: IAutoMovieRig, prefix: string): IAutoMovieStagedCurve => {
      const targets: Addition["on"] = [{ type: "coordinate", coordinate: { body: "any", of: `${prefix}j2`, axis: "turn" }, factor: 3 }];
      return layAdditions({ rig: own, end: 2, additions: [lay(`${prefix}wave`, sine(0.6), targets), lay(`${prefix}noise`, { type: "noise", seed: 2, frequency: 2, parts: 2 }, targets)] }).curveOf(1);
    };
    assert.deepEqual(ask(other, "bend-"), ask(rig, ""));
  });

  test("one declaration swims a row of hinges and drives a row of slides", (): void => {
    const [period, joints] = [1.2, 9];
    const turns: IAutoMovieRig = drawRig(Array.from({ length: joints + 1 }, (_, link) => link - 1));
    const slides: IAutoMovieRig = {
      ...turns,
      joints: (turns.joints ?? []).map((joint, index) => ({
        ...joint,
        motion: { type: "axes" as const, axes: [{ id: "turn", motion: "slide" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: -5, most: 5 }, rest: 0.1 * index }] },
      })),
    };
    for (const [rig, error, size] of [[turns, ERROR, 2], [slides, 1e-4, 0.05]] as const) {
      const { answer, curveOf } = layAdditions({
        rig, end: 6,
        additions: [
          lay("wave", sine(period), Array.from({ length: joints }, (_, index) => on(index + 1, size * (index + 1), (index * period) / joints))),
          lay("wander", { type: "noise", seed: 8, frequency: 0.3, parts: 2 }, [{ type: "frame", frame: { type: "world" }, in: { type: "world" }, turn: { x: 0, y: 5, z: 0 } }]),
        ],
      });
      assert.equal(acceptStaged(answer).frames.length, 1);
      for (let index: number = 0; index < joints; ++index) {
        const [rest, delay] = [rig === slides ? 0.1 * index : 0, (index * period) / joints];
        assert.ok(miss(curveOf(index), (second) => rest + (second < delay ? 0 : size * (index + 1) * Math.sin((2 * Math.PI * (second - delay)) / period)), every(0, 6, 500)) <= error * 1.001);
      }
    }
  });
});

test("the measured shift follows the line between the feet and turns about the moving support", (): void => {
  const lateral = { x: 1, y: 0, z: 0 };
  const front = { x: 0, y: 0, z: 1 };
  const rig: IAutoMovieRig = {
    type: "rig", id: "frame",
    links: ["base", "pivot", "hips", "spine", "left", "right", "leftFoot", "rightFoot"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [
      {
        id: "slide", parent: "base", child: "pivot",
        frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.9, z: 0.05 } },
        motion: { type: "axes", axes: [
          { id: "across", motion: "slide", direction: lateral, range: null, rest: 0 },
          { id: "ahead", motion: "slide", direction: front, range: null, rest: 0 },
          { id: "offset", motion: "slide", direction: lateral, range: null, rest: 0 },
        ] },
      },
      {
        id: "list", parent: "pivot", child: "hips", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [
          { id: "roll", motion: "turn", direction: front, range: null, rest: 0 },
          { id: "back", motion: "slide", direction: lateral, range: null, rest: 0 },
        ] },
      },
      {
        id: "straighten", parent: "hips", child: "spine", frame: TRIAL_ORIGIN,
        motion: { type: "axes", axes: [{ id: "upright", motion: "turn", direction: front, range: null, rest: 0 }] },
      },
      ...([["left", "hips", 0.09, 0, 0], ["right", "hips", -0.09, 0, 0],
        ["leftFoot", "base", 0.15, 0.08, 0.1], ["rightFoot", "base", -0.15, 0.08, 0]] as const)
        .map(([child, parent, x, y, z]) => ({
          id: `at-${child}`, parent, child, frame: { ...TRIAL_ORIGIN, position: { x, y, z } },
          motion: { type: "axes" as const, axes: [] },
        })),
    ],
  };
  const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
  const link = (id: string): number => 7 * admitted.links.findIndex((one) => one.id === id);
  const axis = (id: string): number => admitted.coordinates.findIndex((one) => one.axis === id);
  const [across, ahead, offset, roll, back, upright] = [axis("across"), axis("ahead"), axis("offset"), axis("roll"), axis("back"), axis("upright")];
  const [pivot, hips, spine, left, right, leftFoot, rightFoot] = [link("pivot"), link("hips"), link("spine"), link("left"), link("right"), link("leftFoot"), link("rightFoot")];

  // Alternate sides at six shifts per minute on average. Each transfer takes one to two seconds.
  const draws = AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed("11", "a", "idle", "0"));
  const clock = draws.stream("weight", "clock");
  const goals = draws.stream("weight", "goal");
  const direction: number = draws.stream("weight", "side").float(0) < 0.5 ? -1 : 1;
  const knots = [{ second: 0, value: 0 }];
  for (let index = 0, second = 0; second < 60; ++index) {
    second += 10 * (0.5 + clock.float(2 * index));
    knots.push({ second: second - 1 - clock.float(2 * index + 1), value: knots.at(-1)!.value });
    knots.push({ second, value: (index % 2 === 0 ? direction : -direction) * (0.5 + 0.5 * goals.float(index)) });
  }
  const instants = Object.fromEntries(knots.map(({ second }, i) => [`key${i}`, second]));
  const keys = knots.map(({ value }, i) => ({ at: atMoment(`key${i}`), value, rate: 0 }));
  const target = (of: string, name: string, factor: number): IAutoMovieStagingAddition["on"][number] =>
    ({ type: "coordinate", coordinate: { body: rig.id, of, axis: name }, factor });
  const shift: IAutoMovieStagingAddition = {
    type: "addition", id: "shift", during: always, ramp: 0, law: { type: "keys", curve: { keys } },
    on: [target("slide", "across", 0.2 * 0.3), target("slide", "ahead", 0.2 * 0.1),
      target("list", "roll", 3), target("straighten", "upright", -3)],
  };
  // An explicit interval stands for support on both feet. Neither shift is active
  // on the way from 20 to 30 s, and only independent sway remains after 45 s.
  const instantsOf = { ...instants, off: 20, on: 30, single: 45 };
  const active: IAutoMovieStagingAddition[] = [
    { ...shift, id: "first", during: spanOf(atMoment("start"), atMoment("off")), ramp: 0.5 },
    { ...shift, id: "second", during: spanOf(atMoment("on"), atMoment("single")), ramp: 0.5 },
  ];
  const lay = (additions: readonly IAutoMovieStagingAddition[]) => {
    const result = layAdditions({ rig, end: 60, instants: instantsOf, additions });
    assert.ok(result.answer.success);
    assert.deepEqual(result.answer.warnings ?? [], []);
    return result.curveOf;
  };
  const free = lay([shift]);
  const walking = lay(active);
  const swaying = lay([...active, {
    type: "addition", id: "sway", during: spanOf(atMoment("on")), ramp: 0.5,
    law: { type: "wave", period: 60 / 8, sines: [{ amplitude: 0.02, phase: 0 }] },
    on: [target("slide", "ahead", 1)],
  }]);
  const read = (curve: IAutoMovieStagedCurve, second: number): number => evaluateStagedCurve(curve, second)[0]!;
  const project = (values: Float64Array): Float64Array => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
    rig: admitted, pose: { body: 0, root: TRIAL_ORIGIN, values, velocity: null, rates: null }, want: {},
  })).frames;
  const sample = (curve: typeof free, second: number) => {
    const values = new Float64Array(admitted.coordinates.length);
    const part: number = read(free(roll), second) / 3;
    const end: number = knots.findIndex((key) => key.second > second);
    if (end < 0) near(part, knots.at(-1)!.value, 1e-12, "final load");
    else {
      const first = knots[end - 1]!;
      const last = knots[end]!;
      const u: number = (second - first.second) / (last.second - first.second);
      near(part, first.value + (last.value - first.value) * u * u * (3 - 2 * u), 1e-12, "load between rest keys");
    }
    // The two slides carry the same pivot on opposite sides of the roll.
    // The unattenuated load selects it even as the turn fades out.
    values[offset] = 0.18 * AutoMovieGeometryUnitStepOperations.smootherstepClamped(0.5 + part) - 0.09;
    values[back] = -values[offset]!;
    for (const index of [across, ahead, roll, upright]) values[index] = read(curve(index), second);
    const frames = project(values);
    const x: number = frames[hips]!;
    const y: number = frames[hips + 1]! - 0.9;
    const z: number = frames[hips + 2]! - 0.05;
    const degrees: number = values[roll]!;
    const angle: number = degrees * Math.PI / 180;
    // The minimum-jerk quintic in signed coordinates, saturated at either hip.
    const p: number = Math.max(-0.5, Math.min(0.5, part));
    const r: number = 0.09 * p * (3.75 + p * p * (12 * p * p - 10));
    const extra: number = r * (1 - AutoMovieGeometryMath.cos(angle));
    near(frames[pivot]!, 3 * z + r, 1e-12, "pivot");
    near(x, 3 * z + extra, 1e-12, "across");
    near(z, (x - extra) / 3, 1e-12, "ahead");
    near(y, -r * AutoMovieGeometryMath.sin(angle), 1e-12, "height");
    near(z, 0.2 * 0.1 * degrees / 3, 1e-12, "translation per degree");
    near(frames[hips + 5]!, AutoMovieGeometryMath.sin(angle / 2), 1e-12, "turn");
    near(frames[spine + 5]!, 0, 1e-12, "the back stays upright");
    assert.equal(values[upright]! + degrees, 0);
    if (Math.abs(degrees) >= 1.5) {
      near(Math.max(frames[left + 1]!, frames[right + 1]!), 0.9, 1e-12, "the loaded hip stays level");
      assert.ok(Math.min(frames[left + 1]!, frames[right + 1]!) < 0.9 && x * degrees > 0);
    }
    return { x, y, z, degrees, extra, r, frames, values };
  };
  let peak: number = 0;
  let sway: number = 0;
  for (let index = 0; index <= 200; ++index) {
    peak = Math.max(peak, Math.abs(sample(walking, 19 * index / 200).x));
    const { x, extra } = sample(walking, 45 * index / 200);
    assert.ok(Math.abs(x - extra) <= 0.2 * 0.3 + 1e-12);
    assert.ok(Math.abs(x) <= 0.2 * 0.3 + Math.abs(extra) + 1e-12);
    const moving: number = 20 + 10 * index / 200;
    const single: number = 45 + 15 * index / 200;
    for (const second of [moving, single]) {
      const idle = sample(walking, second);
      assert.equal(idle.x, 0);
      assert.equal(idle.y, 0);
      assert.equal(idle.z, 0);
      assert.equal(idle.degrees, 0);
    }
    assert.equal(read(swaying(ahead), moving), 0);
    sway = Math.max(sway, Math.abs(read(swaying(ahead), single)));
  }
  assert.ok(peak > 0.09 * 0.3);
  assert.ok(sway > 0.005);
  for (const second of [3, 9, 14, 40, 19.75, 30.25, 44.75]) {
    const { frames, values, x, y, z, extra } = sample(walking, second);
    if (second === 3 || second === 9 || second === 14 || second === 40)
      near(values[roll]!, read(free(roll), second), 1e-12, "ungated turn");
    const onlyMove = project(values.map((value, i) => i === across || i === ahead ? value : 0));
    near(onlyMove[hips]!, 3 * z, 1e-12, "translation alone");
    assert.equal(onlyMove[hips + 1], 0.9);
    const onlyTurn = project(values.map((value, i) => i === across || i === ahead ? 0 : value));
    near(onlyTurn[hips]!, extra, 1e-12, "turn alone");
    near(onlyTurn[hips + 1]! - 0.9, y, 1e-12, "turn height");
    near(onlyMove[hips]! + onlyTurn[hips]!, x, 1e-12, "combined position");
    nearAll([...frames.subarray(leftFoot, leftFoot + 3)], [0.15, 0.08, 0.1], 1e-12, "left foot");
    nearAll([...frames.subarray(rightFoot, rightFoot + 3)], [-0.15, 0.08, 0], 1e-12, "right foot");
  }
  let height: number = sample(free, 0).y;
  let speed: number = 0;
  let steepest: number = 0;
  const sides = new Set<number>();
  for (let i = 1; i <= 60_000; ++i) {
    const { degrees, r, y } = sample(free, i / 1000);
    if (Math.abs(degrees) >= 1.5) sides.add(Math.sign(r));
    else if (Math.abs(r) > 0 && Math.abs(r) < 0.09) sides.add(0);
    const next: number = (y - height) * 1000;
    assert.ok(Math.abs(next - speed) < 0.001, `${i}: ${next} after ${speed}`);
    height = y;
    speed = next;
    steepest = Math.max(steepest, Math.abs(degrees));
  }
  assert.ok(steepest > 1.5 && steepest <= 3 + 1e-12);
  assert.deepEqual(sides, new Set([-1, 0, 1]));
});

describe("Draws of a manner", (): void => {
  const FREE: number = 2;
  const manner = (seed: number, free: number): IAutoMovieStagingManner => ({ type: "manner", id: "loose", body: "drawn", during: always, shift: { free }, seed });
  const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const world: IAutoMovieResolvedFrameFixed = { type: "fixed", body: -1, link: -1, site: -1, transform: still };
  /** The curves of a chain of three hinges that is held between two seconds, and once more later. */
  const draw = (seed: number, free: number, later: string | null = null): readonly IAutoMovieStagedCurve[] => {
    const held = { a: world, b: { ...world, body: 0, link: 2 } };
    const { curveOf } = layAdditions({
      rig: drawRig([-1, 0, 1, 2]), end: 4, additions: [manner(seed, free)],
      relations: [{ id: "held", ...held, from: 1, to: 2 }, ...(later === null ? [] : [{ id: later, ...held, from: 2.5, to: 3 }])],
    });
    return [0, 1, 2].map(curveOf);
  };
  const read = (curve: IAutoMovieStagedCurve | undefined, second: number, order: 0 | 1 = 0): number => evaluateStagedCurve(curve, second, order)[0]!;

  test("a number stays while a wish holds, and the change rests there and is nothing at both ends", (): void => {
    for (const curve of draw(3, FREE)) {
      const number: number = read(curve, 1);
      assert.ok(number !== 0);
      for (const second of [1, 1.3, 1.99, 2]) {
        assert.equal(read(curve, second), number);
        assert.ok(Math.abs(read(curve, second, 1)) < 1e-12);
      }
      for (const second of [0, 4]) assert.ok(Math.abs(read(curve, second)) < 1e-12);
      for (let second: number = 0; second <= 4; second += 0.05) assert.ok(Math.abs(read(curve, second)) <= Math.abs(number) * (1 + 1e-12));
    }
  });

  test("the numbers of many seeds have the spread that is stated", (): void => {
    const numbers: readonly number[] = Array.from({ length: 1000 }, (_, seed) => read(draw(seed, FREE)[0], 1.5));
    const mean: number = numbers.reduce((sum, one) => sum + one, 0) / numbers.length;
    const spread: number = Math.sqrt(numbers.reduce((sum, one) => sum + (one - mean) ** 2, 0) / numbers.length);
    // A normal number cut at two deviations has the variance 1 - 4 φ(2) / (2 Φ(2) - 1).
    const expected: number = FREE * Math.sqrt(1 - (4 * Math.exp(-2)) / Math.sqrt(2 * Math.PI) / 0.9544997361036416);
    assert.ok(Math.abs(mean) < (4 * expected) / Math.sqrt(numbers.length));
    assert.ok(Math.abs(spread - expected) < (4 * expected) / Math.sqrt(2 * numbers.length));
    assert.ok(numbers.every((one) => Math.abs(one) <= 2 * FREE));
  });

  test("a wider spread enlarges the same draw, and no other statement changes it", (): void => {
    const [plain, wide, beside, renamed] = [draw(6, FREE), draw(6, 2 * FREE), draw(6, FREE, "other"), draw(6, FREE, "another")];
    plain.forEach((curve, index) => {
      for (const second of [0.4, 1.5, 3.1]) assert.equal(read(wide[index], second), 2 * read(curve, second));
      for (const second of [0.4, 1.5]) {
        assert.equal(read(beside[index], second), read(curve, second));
        assert.equal(read(renamed[index], second), read(curve, second));
      }
    });
    assert.ok(new Set(plain.map((curve) => read(curve, 1.5))).size === 3);
  });
});

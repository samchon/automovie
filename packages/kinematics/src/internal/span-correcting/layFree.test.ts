import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRigFreedom,
  IAutoMovieRigJointMotion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { countPassed } from "../approach-laying/countPassed";
import { chainCurves } from "../curve-writing/chainCurves";
import { standCurve } from "../curve-writing/standCurve";
import { addCurves } from "../least-work/addCurves";
import type { ITimed } from "../leg-solving/ITimed";
import { drawChain } from "../test/drawChain";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { ISolvedKnot } from "./ISolvedKnot";
import { layFree } from "./layFree";

interface ICase {
  readonly name: string;
  readonly turns: boolean;
  readonly seconds: number;
  readonly places: readonly [number, number];
  readonly rates: readonly [number, number];
  readonly limits: { readonly speed: number; readonly acceleration: number; readonly least: number; readonly most: number };
}

// Both ends let go of the ground and meet it with a speed towards the near end of the range. Over the whole time those
// speeds go v T / 4 beyond the middle of the way, which is outside in both.
const CASES: readonly ICase[] = [
  { name: "a knee between a leave and a landing", turns: true, seconds: 0.4, places: [56.39, 59.85], rates: [-817, 751], limits: { speed: 1080, acceleration: 10800, least: 2, most: 140 } },
  { name: "a slide of a machine between two carriages", turns: false, seconds: 0.6, places: [0.25, 0.25], rates: [-2, 2], limits: { speed: 3, acceleration: 60, least: 0, most: 1 } },
];

const piece = (seconds: number, from: number, leaves: number, to: number, comes: number): IAutoMovieStagedCurve => {
  const coefficients: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, seconds, from, leaves, to, comes);
  return { kind: "scalar", width: 1, times: Float64Array.of(0, seconds), coefficients };
};

const time = (
  { turns, seconds, places, limits: { speed, acceleration, least, most } }: ICase,
  statements: readonly IAutoMovieStagingStatement[],
  withObstacle: boolean = false,
): ITimed => {
  const freedom: IAutoMovieRigFreedom = { range: { least, most }, rest: places[0], speed, acceleration };
  const motion: IAutoMovieRigJointMotion = {
    type: "axes", axes: [{ id: "turn", motion: turns ? "turn" : "slide", direction: { x: 1, y: 0, z: 0 }, ...freedom }],
  };
  const solids = withObstacle
    ? [{ kind: "sphere" as const, id: "pad", material: "steel", radius: 0.05, transform: TRIAL_ORIGIN }]
    : [];
  const post = createBlockRig({ id: "post", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
  return timeStaging({
    ...TRIAL_SETTING, id: "lay-free", end: atMoment("end"),
    bodies: [
      placeBody("leg", drawChain("leg", [{ length: 0.4, motion, solids }]), { place: TRIAL_ORIGIN }),
      ...(withObstacle ? [placeBody("post", post, { place: { ...TRIAL_ORIGIN, position: { x: 5, y: 0, z: 0 } } }, true)] : []),
    ],
    statements: [momentAt("begin", 0), momentAt("mid", seconds / 2), momentAt("end", seconds), ...statements],
  });
};

/** The movement below from rest to rest, and a correction that brings both speeds. */
const lay = (
  one: ICase,
  statements: readonly IAutoMovieStagingStatement[] = [],
  share: number = 1,
  withObstacle: boolean = false,
): {
  readonly timed: ITimed;
  readonly given: IAutoMovieResolvedPieces;
  readonly laid: IAutoMovieResolvedPieces;
  readonly sumOf: (part: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve;
} => {
  const { seconds, places: [from, to], rates: [leaves, comes] } = one;
  const interval = { start: 0, end: seconds };
  const partOf = (curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
    body: 0, interval, holder: -1, place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    coordinates: [curve], still: new Float64Array(1),
  });
  const timed: ITimed = time(one, statements, withObstacle);
  const below: IAutoMovieResolvedPieces = partOf(piece(seconds, from, 0, to, 0));
  const given: IAutoMovieResolvedPieces = partOf(piece(seconds, 0, share * leaves, 0, share * comes));
  return {
    timed,
    given,
    laid: layFree(timed, [below], given, [0, seconds]),
    sumOf: ({ coordinates: [curve] }) => addCurves(below.coordinates[0]!, curve!),
  };
};

function freeKnots(times: Float64Array): ISolvedKnot[] {
  const pose = { bodies: [] };
  return Array.from(times, (second) => ({
    second, pose,
    asked: [{
      statements: new Int32Array(), after: new Int32Array(),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
    }],
    parts: [{ pose, answers: [], limits: [], rounds: 1, stopped: "settled", eased: true, freeRates: Int32Array.of(0) }],
  }));
}

describe("layFree", (): void => {
  for (const count of [8, 16]) {
    test(`each of ${count} adjacent repairs reads its own support and writes one final curve`, () => {
      const duration = 0.625;
      const timed = time({ ...CASES[1]!, seconds: count * duration }, []);
      const base = lay(CASES[1]!).given;
      const run = (size: number) => {
        const seconds = Array.from({ length: size + 1 }, (_, i) => i * duration);
        const life = { start: 0, end: size * duration };
        let reads = 0;
        const below = Array.from({ length: size * 2 }, (_, i) => {
          const interval = { start: i * duration / 2, end: (i + 1) * duration / 2 };
          return {
            ...base, get interval() { ++reads; return interval; },
            coordinates: [standCurve("scalar", [0.25], interval)],
          };
        });
        const parts = seconds.slice(1).map((end, index) => ({
          ...piece(duration, 0, -2, 0, 2), times: Float64Array.of(seconds[index]!, end),
        }));
        const given = { ...base, interval: life, coordinates: [chainCurves(parts)] };
        const expected = chainCurves(parts.map((part, i) => {
          const interval = { start: seconds[i]!, end: seconds[i + 1]! };
          return layFree(timed, below.slice(2 * i, 2 * i + 2),
            { ...base, interval, coordinates: [part] }, [interval.start, interval.end]).coordinates[0]!;
        }));
        reads = 0;
        let locks = 0;
        const stops = Array.from({ length: size }, (_, index) => ({
          statement: 0, body: 0, coordinate: 0, value: 0, rate: 0,
          interval: { get start() { ++locks; return life.end + index; }, end: life.end + index + 1 },
        }));
        const copies = vi.spyOn(Float64Array.prototype, "set");
        try {
          const laid = layFree(timed, below, given, seconds, {
            corrections: [], raised: [], runs: [], locks: stops,
          });
          const written = copies.mock.calls.reduce((sum, [source]) => sum + source.length, 0);
          assert.notEqual(laid, given);
          return { reads, locks, written, curve: laid.coordinates[0]!, expected };
        } finally {
          copies.mockRestore();
        }
      };
      const one = run(1);
      const all = run(count);
      const { expected } = all;
      assert.deepEqual(all.curve, expected);
      const budget = count * one.written + expected.times.length + count + expected.coefficients.length;
      const work = JSON.stringify({ reads: all.reads, locks: all.locks, written: all.written, budget });
      assert.ok(all.reads <= 14 * count && all.locks <= 3 * count && all.written <= budget, work);
    });
  }

  test.each([-1, 1])("a held hinge keeps both solved tangents when the cubic peaks too high, sign %i", (sign) => {
    // A hinge about X keeps the tip on x = 0 for the whole hold.
    const open = { type: "open" } as const;
    const hold: IAutoMovieStagingStatement = {
      type: "relation", id: "rail", during: spanOf(atMoment("begin"), atMoment("end")),
      a: TRIAL_WORLD, b: onBody("leg", "tip"), meet: "frames",
      hold: { x: { type: "held", value: 0 }, y: open, z: open, turnX: open, turnY: open, turnZ: open },
    };
    const sample: ICase = {
      name: "held", turns: true, seconds: 1, places: [0, sign], rates: [0, 0.5 * sign],
      limits: { speed: 2, acceleration: 4, least: -2, most: 2 },
    };
    const { given, laid, sumOf, timed } = lay(sample, [hold]);
    assert.ok(timed.reads.bodies[0]!.coordinates[0]!.length);
    assert.equal(countPassed(sumOf(given), sample.limits, 0), 1);
    const sum = sumOf(laid);
    assert.equal(countPassed(sum, sample.limits, 0), 0);
    assert.equal(sum.times.length, 3);
    for (const at of [0, 1] as const) {
      near(evaluateStagedCurve(sum, at)[0]!, sample.places[at], 1e-12, "solved angle");
      near(evaluateStagedCurve(sum, at, 1)[0]!, sample.rates[at], 1e-12, "solved rate");
    }
    const fixed = goalOnValue({ id: "middle", at: atMoment("mid"), body: "leg", of: "joint-1", axis: "turn", value: 0, spread: 0 });
    for (const refused of [lay(sample, [hold, fixed]), lay({ ...sample, limits: { ...sample.limits, acceleration: 2 } }, [hold])])
      assert.equal(refused.laid, refused.given);

    // A root or a base can change its cubic inside the same solved gap.
    // Even its unlabelled knot keeps its angle and incoming tangent.
    const baseCurve = {
      ...piece(1, 0, 0, 0, 0),
      times: Float64Array.of(0, 0.5, 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 2.5 * sign, -3 * sign),
    };
    const rest = { ...given, coordinates: [piece(1, 0, 0, 0, 0)] };
    const revised = layFree(timed, [{ ...given, coordinates: [baseCurve] }], rest, [0, 1]);
    const actual = addCurves(baseCurve, revised.coordinates[0]!);
    assert.equal(countPassed(actual, sample.limits, 0), 0);
    for (const at of [0, 0.5, 1])
      for (const order of [0, 1] as const)
        near(evaluateStagedCurve(actual, at, order)[0]!, evaluateStagedCurve(baseCurve, at, order)[0]!, 1e-12, "base knot");
  });

  test.each(CASES)("$name is laid with both speeds, within its range and its limits", (one): void => {
    const { given, laid, sumOf } = lay(one);
    assert.ok(countPassed(sumOf(given), one.limits, 1e-6) > 0);
    const sum: IAutoMovieStagedCurve = sumOf(laid);
    assert.equal(countPassed(sum, one.limits, 1e-6), 0);
    for (const [index, second] of [0, one.seconds].entries()) {
      near(evaluateStagedCurve(sum, second)[0]!, one.places[index]!, 1e-6 * one.limits.most, `The place at ${second} s`);
      near(evaluateStagedCurve(sum, second, 1)[0]!, one.rates[index]!, 1e-6 * one.limits.speed, `The speed at ${second} s`);
    }
  });

  test.each(CASES)("$name keeps its way where nothing is passed, and where something is stated in between", (one): void => {
    const slow = lay(one, [], 0.1);
    assert.equal(slow.laid, slow.given);
    const stated = lay(one, [goalOnValue({ id: "asked", at: atMoment("mid"), body: "leg", of: "joint-1", axis: "turn", value: one.places[0], spread: 0 })]);
    assert.equal(stated.laid, stated.given);
  });

  test.each(CASES)("$name still lays limits and eases free rates across an active meeting", (one): void => {
    const meeting: IAutoMovieStagingStatement = {
      type: "meeting",
      id: "gap",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: { bodies: ["leg"] },
      b: { bodies: ["post"] },
      law: { type: "solid", depth: 0 },
    };
    const { timed, given, laid, sumOf } = lay(one, [meeting], 1, true);
    const meetingIndex: number = timed.staging.statements.findIndex(({ statement }) => statement.id === "gap");
    assert.ok(timed.reads.bodies[0]!.coordinates[0]!.includes(meetingIndex));
    assert.ok(countPassed(sumOf(given), one.limits, 1e-6) > 0);
    const sum: IAutoMovieStagedCurve = sumOf(laid);
    assert.equal(countPassed(sum, one.limits, 1e-6), 0);
  });

  test("a free hinge meets both limits when no single cubic fits each gap", () => {
    // Ramping to 1.5 degrees/s in 2/3 s, coasting for 2/3 s and braking
    // for 2/3 s reaches all three angles at just 2.25 degrees/s².
    const sample: ICase = {
      name: "free hinge", turns: true, seconds: 2, places: [0, 2], rates: [0, 0],
      limits: { speed: 1.7, acceleration: 2.5, least: 0, most: 2 },
    };
    const times = Float64Array.of(0, 1, 2);
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients: Float64Array.of(0, 0, 3, -2, 1, 0, 3, -2),
    };
    const timed = time(sample, []);
    const interval = { start: 0, end: sample.seconds };
    const base: IAutoMovieResolvedPieces = {
      body: 0, interval, holder: -1, still: new Float64Array(1),
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [null],
    };
    const part = { ...base, coordinates: [curve] };
    const knots = freeKnots(times);
    const fit = (input: ITimed, interior: ISolvedKnot) =>
      layFree(input, [base], part, [...times], undefined, [knots[0]!, interior, knots[2]!]);
    const middle = knots[1]!;
    assert.equal(fit(timed, { ...middle, before: middle.pose }), part);
    const impossible = time({ ...sample, limits: { ...sample.limits, acceleration: 1.9 } }, []);
    assert.equal(fit(impossible, middle), part);
    const result = fit(timed, middle).coordinates[0]!;
    assert.equal(countPassed(result, sample.limits, 0), 0);
    for (const second of times)
      near(evaluateStagedCurve(result, second)[0]!, second, 1e-12, "solved angle");
    for (const second of [0, 2])
      near(evaluateStagedCurve(result, second, 1)[0]!, 0, 1e-12, "fixed end rate");
    for (let i = 1; i + 1 < result.times.length; ++i) {
      const h = result.times[i]! - result.times[i - 1]!;
      const angle = AutoMovieGeometryCubicPieceOperations.cubicValue(result.coefficients, 4 * (i - 1), h);
      near(angle, result.coefficients[4 * i]!, 1e-12, "continuous joint angle");
      const incoming = AutoMovieGeometryCubicPieceOperations.cubicRate(result.coefficients, 4 * (i - 1), h);
      near(incoming, result.coefficients[4 * i + 1]!, 1e-12, "continuous joint speed");
    }
  });

  test("an active meeting allows easeSpanRates inside its span while still cutting at its boundary", (): void => {
    const limits = { speed: 1.5, acceleration: 4, least: 0, most: 1.1875 };
    const times = Float64Array.of(0, 1, 1.5);
    const givenCurve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients: Float64Array.of(0, 0, 3, -2, 1, 0, 2.25, -3),
    };
    const interval = { start: 0, end: 1.5 };
    const knots = freeKnots(times);
    const run = (until: "mid" | "end", step?: number): IAutoMovieStagedCurve => {
      const freedom: IAutoMovieRigFreedom = { range: { least: limits.least, most: limits.most }, rest: 0, speed: limits.speed, acceleration: limits.acceleration };
      const solids = [{ kind: "sphere" as const, id: "pad", material: "steel", radius: 0.05, transform: TRIAL_ORIGIN }];
      const post = createBlockRig({ id: "post", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "lay-free-meeting", end: atMoment("end"),
        bodies: [
          placeBody("leg", drawChain("leg", [{ length: 0.4, freedom, solids }]), { place: TRIAL_ORIGIN }),
          placeBody("post", post, { place: { ...TRIAL_ORIGIN, position: { x: 5, y: 0, z: 0 } } }, true),
        ],
        statements: [
          momentAt("begin", 0), momentAt("mid", 1), momentAt("end", 1.5),
          {
            type: "meeting", id: "gap",
            during: spanOf(atMoment("begin"), atMoment(until)),
            a: { bodies: ["leg"] }, b: { bodies: ["post"] },
            law: { type: "solid", depth: 0 },
          },
        ],
      });
      const meetingIndex: number = timed.staging.statements.findIndex(({ statement }) => statement.id === "gap");
      assert.ok(timed.reads.bodies[0]!.coordinates[0]!.includes(meetingIndex));
      const below: IAutoMovieResolvedPieces = {
        body: 0, interval, holder: -1,
        place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [{
          ...standCurve("scalar", [0], interval),
          ...(step === undefined ? {} : { terminal: Float64Array.of(step) }),
        }], still: new Float64Array(1),
      };
      const part: IAutoMovieResolvedPieces = { ...below, coordinates: [givenCurve] };
      const laid = layFree(timed, [below], part, [...times], undefined, knots);
      return laid.coordinates[0]!;
    };
    const stepped = run("end", -0.25);
    const outgoing = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(stepped, 1.5, "right", outgoing);
    near(outgoing[0]!, 1.1875, 1e-12, "the outgoing base is excluded from the correction");
    const spanned = run("end");
    assert.equal(countPassed(spanned, limits, 0), 0);
    near(evaluateStagedCurve(spanned, 1, 1)[0]!, 1, 1e-9, "interior free rate eased inside meeting");
    const cut = run("mid");
    near(evaluateStagedCurve(cut, 1, 1)[0]!, 0, 1e-9, "meeting boundary still cuts easeSpanRates");
  });

  test("indexes below pieces and locks once across many gaps instead of rescanning per gap", (): void => {
    const one = CASES[0]!;
    const { seconds, places: [from, to], rates: [leaves, comes] } = one;
    const interval = { start: 0, end: seconds };
    const timed = time(one, []);
    const partOf = (body: number, curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
      body, interval, holder: -1,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [curve], still: new Float64Array(1),
    });
    const rawBelow: IAutoMovieResolvedPieces[] = [
      partOf(0, piece(seconds, from, 0, to, 0)),
      ...Array.from({ length: 24 }, (_, i) => partOf(i + 1, standCurve("scalar", [0], interval))),
    ];
    const rawLocks = Array.from({ length: 30 }, (_, i) => ({
      statement: 0, body: i + 1, coordinate: 0,
      interval: { start: 0, end: seconds }, value: 0, rate: 0,
    }));
    let belowReads: number = 0;
    const countedBelow = new Proxy(rawBelow, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++belowReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    let lockReads: number = 0;
    const countedLocks = new Proxy(rawLocks, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++lockReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const given = partOf(0, piece(seconds, 0, leaves, 0, comes));
    const grid = Array.from({ length: 11 }, (_, i) => (seconds * i) / 10);
    const laid = layFree(timed, countedBelow, given, grid, {
      corrections: [], raised: [], runs: [], locks: countedLocks,
    });
    assert.ok(laid.coordinates[0] !== null);
    // Indexed once in O(|below| + |locks|); scanning per gap reads O(gaps * (|below| + |locks|)) > 250 + 300.
    assert.equal(belowReads, rawBelow.length);
    assert.equal(lockReads, rawLocks.length);
  });

  test("repairs acceleration-exceeding cubics under a held base while preserving bare base splits, exact 3 knots, 1e-12 ends, and all refusals", (): void => {
    // Reproduces Walk 12 hip1.swing [6.845729537, 6.85] (h = 4.270463 ms):
    // a0 = -14224.39 deg/s^2 > 10800 while required.fixed = 8539.43 < 10800.
    const h = 0.004270463;
    const walkCase: ICase = {
      name: "walk-12-hip1-swing",
      turns: true,
      seconds: h,
      places: [-22.8389, -22.9],
      rates: [-0.427, -11.672],
      limits: { speed: 1080, acceleration: 10800, least: -120, most: 120 },
    };
    const baseStatement: IAutoMovieStagingStatement = {
      type: "base",
      id: "limb-base",
      body: "leg",
      during: spanOf(atMoment("begin"), atMoment("end")),
      pace: { type: "keyed" },
      keys: [
        { at: atMoment("begin"), values: [{ of: "joint-1", axis: "turn", value: -22.8389 }] },
        { at: atMoment("end"), values: [{ of: "joint-1", axis: "turn", value: -22.9 }] },
      ],
    };
    const open = { type: "open" } as const;
    const holdStatement: IAutoMovieStagingStatement = {
      type: "relation",
      id: "sole-hold",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: TRIAL_WORLD,
      b: onBody("leg", "tip"),
      meet: "frames",
      hold: { x: { type: "held", value: 0 }, y: open, z: open, turnX: open, turnY: open, turnZ: open },
    };
    const interval = { start: 0, end: h };
    const partOf = (curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
      body: 0,
      interval,
      holder: -1,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [curve],
      still: new Float64Array(1),
    });
    const under = partOf(piece(h, -22.8389, 0, -22.9, 0));
    const corr = partOf(piece(h, 0, -0.427, 0, -11.672));
    const rawSum = addCurves(under.coordinates[0]!, corr.coordinates[0]!);
    assert.equal(countPassed(rawSum, walkCase.limits, 0.5), 1, "raw cubic must exceed acceleration only");

    // 1) Bare base without any active contact hold stays untouched so correctSpans retains its declared split.
    const bareBaseTimed = time(walkCase, [baseStatement]);
    assert.ok(bareBaseTimed.reads.bodies[0]!.coordinates[0]!.length > 0, "base statement must register in reads");
    assert.equal(layFree(bareBaseTimed, [under], corr, [0, h]), corr, "bare base must stay protected for span splitting");

    // 2) Base underneath an active contact hold uses easeContactGap: exact 3 knots, 1e-12 values and rates.
    const heldBaseTimed = time(walkCase, [baseStatement, holdStatement]);
    assert.equal(heldBaseTimed.reads.bodies[0]!.coordinates[0]!.length, 2, "base and relation must both register in reads");
    const repaired = layFree(heldBaseTimed, [under], corr, [0, h]);
    assert.notEqual(repaired, corr, "easeContactGap must run under a base inside a contact hold");
    const sum = addCurves(under.coordinates[0]!, repaired.coordinates[0]!);
    assert.equal(countPassed(sum, walkCase.limits, 0.5), 0);
    assert.equal(sum.times.length, 3);
    for (const [i, at] of [0, h].entries()) {
      near(evaluateStagedCurve(sum, at)[0]!, walkCase.places[i]!, 1e-12, `base end value ${at}`);
      near(evaluateStagedCurve(sum, at, 1)[0]!, walkCase.rates[i]!, 1e-12, `base end rate ${at}`);
    }

    // An independently stated outgoing base cannot change the incoming repair or its outgoing offset.
    const stepped = partOf({ ...under.coordinates[0]!, terminal: Float64Array.of(-18) });
    const offset = partOf({ ...corr.coordinates[0]!, terminal: Float64Array.of(2) });
    for (const timing of [heldBaseTimed, time(walkCase, [])]) {
      const repairedStep = layFree(timing, [stepped], offset, [0, h]);
      assert.notEqual(repairedStep, offset);
      const together = addCurves(stepped.coordinates[0]!, repairedStep.coordinates[0]!);
      const value = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(together, h, "right", value);
      near(value[0]!, -16, 1e-12, "outgoing value after accelerating into a step");
      near(evaluateStagedCurve(together, h)[0]!, -22.9, 1e-12, "incoming value before the step");
    }

    // 3) All three negative controls under base + hold still refuse:
    // a) Mid-gap goal blocks repair.
    const midGoal = goalOnValue({ id: "mid-pin", at: atMoment("mid"), body: "leg", of: "joint-1", axis: "turn", value: -22.87, spread: 0 });
    assert.equal(layFree(time(walkCase, [baseStatement, holdStatement, midGoal]), [under], corr, [0, h]), corr);
    // b) Infeasible acceleration limit (below required.fixed = 8539.43) refuses.
    const infeasibleCase: ICase = { ...walkCase, limits: { ...walkCase.limits, acceleration: 8000 } };
    assert.equal(layFree(time(infeasibleCase, [baseStatement, holdStatement]), [under], corr, [0, h]), corr);
    // c) Range excess (passed >= 2) under base + hold blocks layBetween so base shape is not replaced.
    const tightRangeCase: ICase = { ...walkCase, limits: { ...walkCase.limits, least: -23, most: 0 } };
    const outOfRangeUnder = partOf(piece(h, -22.8389, 0, -23.5, 0));
    assert.equal(layFree(time(tightRangeCase, [baseStatement, holdStatement]), [outOfRangeUnder], corr, [0, h]), corr);

    // 4) Unshaped free gap still repairs with exact 1e-12 endpoints and tangents.
    const freeTimed = time(walkCase, []);
    const freeRepaired = layFree(freeTimed, [under], corr, [0, h]);
    assert.notEqual(freeRepaired, corr, "layFree must repair unshaped acceleration-only gap");
    const freeSum = addCurves(under.coordinates[0]!, freeRepaired.coordinates[0]!);
    assert.equal(countPassed(freeSum, walkCase.limits, 0.5), 0);
    for (const [i, at] of [0, h].entries()) {
      near(evaluateStagedCurve(freeSum, at)[0]!, walkCase.places[i]!, 1e-12, `free end value ${at}`);
      near(evaluateStagedCurve(freeSum, at, 1)[0]!, walkCase.rates[i]!, 1e-12, `free end rate ${at}`);
    }
  });

  test("eases an excessive sub-piece beside an earlier correction knot without altering that knot or its tangents", (): void => {
    const hLeft = 0.040681011832777614;
    const hRight = 0.004270462766946537;
    const total = hLeft + hRight;
    const walkCase: ICase = {
      name: "walk-12-inner-correction-knot",
      turns: true,
      seconds: total,
      places: [-22.800164095555626, -22.899996626724832],
      rates: [-1.3773742755922778, -11.672212132456783],
      limits: { speed: 1080, acceleration: 10800, least: -80, most: 80 },
    };
    const open = { type: "open" } as const;
    const holdStatement: IAutoMovieStagingStatement = {
      type: "relation",
      id: "sole-hold",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: TRIAL_WORLD,
      b: onBody("leg", "tip"),
      meet: "frames",
      hold: { x: { type: "held", value: 0 }, y: open, z: open, turnX: open, turnY: open, turnZ: open },
    };
    const timed = time(walkCase, [holdStatement]);
    const interval = { start: 0, end: total };
    const leftPiece = piece(hLeft, -22.800164095555626, -1.3773742755922778, -22.83893092160959, -0.42703765823136164);
    const rightPieceRaw = piece(hRight, -22.83893092160959, -0.427037658231361, -22.899996626724832, -11.672212132456783);
    const rightPiece: IAutoMovieStagedCurve = { ...rightPieceRaw, times: Float64Array.of(hLeft, total) };
    const twoPieceUnder: IAutoMovieStagedCurve = chainCurves([leftPiece, rightPiece]);
    const partOf = (curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
      body: 0,
      interval,
      holder: -1,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [curve],
      still: new Float64Array(1),
    });
    const under = partOf(twoPieceUnder);
    const zeroCorr = partOf(piece(total, 0, 0, 0, 0));
    const earlierCorrection = partOf(twoPieceUnder);
    assert.equal(countPassed(twoPieceUnder, walkCase.limits, 0.5), 1);

    const repaired = layFree(timed, [under], zeroCorr, [0, total], {
      corrections: [earlierCorrection],
      raised: [],
      runs: [],
      locks: [],
    });
    assert.notEqual(repaired, zeroCorr, "earlier correction knot inside gap must not block easeContactGap");
    const sum = addCurves(twoPieceUnder, repaired.coordinates[0]!);
    assert.equal(countPassed(sum, walkCase.limits, 0.5), 0);
    // The earlier correction's interior knot and both its one-sided tangents stay exact.
    for (const at of [0, hLeft, total]) {
      near(evaluateStagedCurve(sum, at)[0]!, evaluateStagedCurve(twoPieceUnder, at)[0]!, 1e-12, `value at ${at}`);
      near(evaluateStagedCurve(sum, at, 1)[0]!, evaluateStagedCurve(twoPieceUnder, at, 1)[0]!, 1e-12, `rate at ${at}`);
    }
    // Negative control: range excess beyond TRIAL_SETTING angle tolerance (1 deg) still refuses so layBetween cannot erase the earlier correction knot.
    const rangeCase: ICase = {
      ...walkCase,
      places: [-20, -20],
      limits: { ...walkCase.limits, least: -20, most: 80 },
    };
    assert.equal(
      layFree(time(rangeCase, [holdStatement]), [under], zeroCorr, [0, total], {
        corrections: [earlierCorrection],
        raised: [],
        runs: [],
        locks: [],
      }),
      zeroCorr,
    );
  });

  test("collapses C1 unsolved base sub-pieces inside a contact hold when piece-by-piece easing cannot brake, while keeping correction knots and velocity jumps", (): void => {
    // Exact Walk 12 hip1.swing gap [6.845729537, 6.851] (5.27046 ms) where under's base
    // layApproach adds C1-continuous interior knots at 6.85 and 6.8505 with rate -11.672 deg/s
    // at 6.85 (requiring > 11,672 > 10,800 deg/s^2 over the final 1 ms piece, while the whole
    // 5.27 ms gap eases cleanly at ~9,301 deg/s^2).
    const t1 = 0.004270462766946537;
    const t2 = 0.004770462766946537;
    const total = 0.005270462766946537;
    const v0 = -22.83893092160959;
    const r0 = -0.42703765823136164;
    const v1 = -22.899996626724832;
    const r1 = -11.672212132456783;
    const v2 = -22.9035;
    const r2 = -4.5;
    const v3 = -22.904646;
    const r3 = 0;
    const walkCase: ICase = {
      name: "walk-12-base-subpieces",
      turns: true,
      seconds: total,
      places: [v0, v3],
      rates: [r0, r3],
      limits: { speed: 1080, acceleration: 10800, least: -80, most: 80 },
    };
    const open = { type: "open" } as const;
    const holdStatement: IAutoMovieStagingStatement = {
      type: "relation",
      id: "sole-hold",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: TRIAL_WORLD,
      b: onBody("leg", "tip"),
      meet: "frames",
      hold: { x: { type: "held", value: 0 }, y: open, z: open, turnX: open, turnY: open, turnZ: open },
    };
    const timed = time(walkCase, [holdStatement]);
    const interval = { start: 0, end: total };
    const p1 = piece(t1, v0, r0, v1, r1);
    const p2 = { ...piece(t2 - t1, v1, r1, v2, r2), times: Float64Array.of(t1, t2) };
    const p3 = { ...piece(total - t2, v2, r2, v3, r3), times: Float64Array.of(t2, total) };
    const smoothThree: IAutoMovieStagedCurve = chainCurves([p1, p2, p3]);
    const partOf = (curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
      body: 0,
      interval,
      holder: -1,
      place: standCurve("place", [0, 0, 0], interval),
      attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      coordinates: [curve],
      still: new Float64Array(1),
    });
    const under = partOf(smoothThree);
    const zeroCorr = partOf(piece(total, 0, 0, 0, 0));
    assert.equal(countPassed(smoothThree, walkCase.limits, 0.5), 1);

    // Positive case: C1 unsolved base sub-pieces collapse to one [0, total] Hermite cubic and ease within 10,800 deg/s^2.
    const repaired = layFree(timed, [under], zeroCorr, [0, total]);
    assert.notEqual(repaired, zeroCorr, "C1 unsolved base sub-pieces inside a contact hold should ease across the whole solved gap");
    const sum = addCurves(smoothThree, repaired.coordinates[0]!);
    assert.equal(countPassed(sum, walkCase.limits, 0.5), 0);
    for (const [at, expectedVal, expectedRate] of [[0, v0, r0], [total, v3, r3]] as const) {
      near(evaluateStagedCurve(sum, at)[0]!, expectedVal, 1e-12, `endpoint value at ${at}`);
      near(evaluateStagedCurve(sum, at, 1)[0]!, expectedRate, 1e-12, `endpoint rate at ${at}`);
    }

    // Negative control 1: an earlier correction knot at t1 must NOT be collapsed.
    assert.equal(
      layFree(timed, [under], zeroCorr, [0, total], {
        corrections: [under],
        raised: [],
        runs: [],
        locks: [],
      }),
      zeroCorr,
    );

    // Negative control 2: a C0 velocity jump at t1 must NOT be collapsed.
    const jumpP2 = { ...piece(t2 - t1, v1, r1 + 5, v2, r2), times: Float64Array.of(t1, t2) };
    const jumped = partOf(chainCurves([p1, jumpP2, p3]));
    assert.equal(layFree(timed, [jumped], zeroCorr, [0, total]), zeroCorr);

    // Negative control 3: infeasible single-gap acceleration cap (5000 < ~9301) still refuses.
    const tooTight: ICase = { ...walkCase, limits: { ...walkCase.limits, acceleration: 5000 } };
    assert.equal(layFree(time(tooTight, [holdStatement]), [under], zeroCorr, [0, total]), zeroCorr);
  });

  test("eases acceleration-only cubics inside an interval goal and ignores read-only lag additions while keeping point goals and targeted additions fixed", (): void => {
    const sample: ICase = {
      name: "goal-and-lag",
      turns: true,
      seconds: 1,
      places: [0, 1],
      rates: [0, 0.5],
      limits: { speed: 2, acceleration: 4, least: -2, most: 2 },
    };
    const intervalGoal: IAutoMovieStagingStatement = {
      type: "goal",
      id: "window",
      when: spanOf(atMoment("begin"), atMoment("end")),
      aim: {
        type: "measure",
        measure: { type: "coordinate", coordinate: { body: "leg", of: "joint-1", axis: "turn" } },
        within: { least: -2, most: 2 },
      },
    };
    const readOnlyLag: IAutoMovieStagingStatement = {
      type: "addition",
      id: "trail",
      during: spanOf(atMoment("begin"), atMoment("end")),
      ramp: 0,
      law: { type: "lag", of: { body: "leg", of: "joint-1", axis: "turn" }, delay: 0.1 },
      on: [{ type: "frame", frame: onBody("leg", "tip"), in: TRIAL_WORLD, move: { x: 0.1, y: 0, z: 0 } }],
    };
    const targetedLag: IAutoMovieStagingStatement = {
      ...readOnlyLag,
      id: "targeted",
      law: { type: "decay", from: atMoment("begin"), start: "displacement", frequency: 1, damping: 0.5 },
      on: [{ type: "coordinate", coordinate: { body: "leg", of: "joint-1", axis: "turn" }, factor: 0.1 }],
    };
    const { given, laid, sumOf } = lay(sample, [intervalGoal, readOnlyLag]);
    assert.notEqual(laid, given);
    const sum = sumOf(laid);
    assert.equal(countPassed(sum, sample.limits, 0), 0);
    for (const at of [0, 1] as const) {
      near(evaluateStagedCurve(sum, at)[0]!, sample.places[at], 1e-12, "goal endpoint value");
      near(evaluateStagedCurve(sum, at, 1)[0]!, sample.rates[at], 1e-12, "goal endpoint rate");
    }
    // Negative controls: a mid-gap point goal or an addition targeting the coordinate itself stays protected.
    const pointGoal = goalOnValue({ id: "middle", at: atMoment("mid"), body: "leg", of: "joint-1", axis: "turn", value: 0.5, spread: 0 });
    const pointed = lay(sample, [intervalGoal, pointGoal]);
    assert.equal(pointed.laid, pointed.given);
    const targeted = lay(sample, [intervalGoal, targetedLag]);
    assert.equal(targeted.laid, targeted.given);
  });
});

import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingPath,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsTimeSetting } from "../../services/AutoMovieKinematicsTimeSetting";
import { layAdded } from "../frame-adding/layAdded";
import type { ILeg } from "../leg-solving/ILeg";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { momentKeys } from "../staging-opening/momentKeys";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { layWays } from "../way-playing/layWays";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

const cart = (id: string, x: number) =>
  placeBody(
    id,
    createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] }),
    { place: { position: { x, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
    true,
  );

/** A cart that sets off from rest and passes its last point at 1 m/s. */
const drive = (id: string, x: number, length: number, end: string, pace: IAutoMovieStagingPath["pace"] = { type: "eased" }): IAutoMovieStagingStatement => ({
  type: "path", id: `${id}-drives`, during: spanOf(atMoment("begin"), atMoment(end)), pace,
  course: {
    type: "points", frame: onBody(id), in: TRIAL_WORLD, attitude: { type: "free" },
    points: [{ place: { x, y: 0, z: 0 } }, { place: { x, y: 0, z: length }, velocity: { x: 0, y: 0, z: 1 } }],
  },
});

/** A moment that would like to come 50 s behind the begin. */
const COMES: IAutoMovieStagingStatement = {
  type: "instant", id: "comes", bounds: [{ after: atMoment("begin"), least: 0, prefers: 50 }],
};

const stageOf = (bodies: IAutoMovieStaging["bodies"], statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "arrives", end: atMoment("end"), bodies, statements: [momentAt("begin", 0), momentAt("end", 60), ...statements],
});

/** The free cart comes when its speed lets it. The other one has a stated second, and is there or not. */
const stage = (soon: readonly [length: number, second: number] | null): IAutoMovieStaging =>
  stageOf(
    [cart("free", 0), ...(soon === null ? [] : [cart("bound", 5)])],
    [COMES, drive("free", 0, 3, "comes"), ...(soon === null ? [] : [momentAt("soon", soon[1]), drive("bound", 5, soon[0], "soon")])],
  );

/** The number of the moment that a statement names. */
const numberOf = ({ statements }: IAutoMovieResolvedStaging, id: string): number =>
  statements.find(({ address }) => address.path[0] === id)!.from;

/** Set the times, of a leg where one is given. A moment is found by a duration that leads to it, or by its statement. */
const settle = (staging: IAutoMovieStaging, legOf?: (staging: IAutoMovieResolvedStaging) => ILeg) => {
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
  const laid = valueOf(layWays({ passes, ...declared }));
  const timed = valueOf(AutoMovieKinematicsTimeSetting.set({
    passes, ...declared, ways: laid, state: { durations: [], limits: new Map(), wanted: [] },
    ...(legOf === undefined ? {} : { leg: legOf(declared.staging) }),
  }));
  const { seconds } = timed.schedule;
  const { durations, statements } = declared.staging;
  return {
    timed,
    told: timed.told.map(({ kind, segments }) => [kind, segments.join(".")] as const),
    kept: timed.ways.map(({ way }) => laid.includes(way)),
    secondBehind: (isIt: (duration: IAutoMovieResolvedDuration) => boolean): number => seconds[durations.find(isIt)!.to]!,
    secondOf: (id: string): number => seconds[numberOf(declared.staging, id)]!,
    lengths: timed.ways.map(({ way }) => seconds[statements[way.statement]!.to]! - seconds[statements[way.statement]!.from]!),
  };
};

/** The second at which the free cart comes. */
const comes = (staging: IAutoMovieStaging): number => settle(staging).secondBehind(({ prefers }) => prefers === 50);

describe("Contacts on both sides of a cancellation", (): void => {
  const first = (): ILeg => ({ second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] });
  const contact = (id: string, from: string, to: string, approach?: string): IAutoMovieStagingStatement =>
    meetAt(id, spanOf(atMoment(`../${from}`), atMoment(`../${to}`)), onBody("front"), onBody("back"),
      approach === undefined ? {} : { begin: { over: 0, approach: { from: atMoment(`../${approach}`) } } });
  const scene = (...statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging =>
    stageOf([cart("front", 0), cart("back", 1)], [
      momentAt("cut", 5), momentAt("out", 10), momentAt("land", 20), momentAt("later", 25), ...statements,
    ]);
  const spans = ({ schedule, told }: ITimed): readonly number[][] => {
    assert.deepEqual(told, []);
    return schedule.phases.flatMap(({ interval, relations }) =>
      Array.from(relations, () => [interval.start, interval.end]));
  };
  const after = ({ cut, schedule: { seconds } }: ITimed) => (read: IAutoMovieResolvedStaging): ILeg => {
    assert.notEqual(cut, null);
    const second: number = seconds[cut!]!;
    const keys: readonly string[] = momentKeys(read);
    const passed = new Map<string, number>();
    keys.forEach((key, moment) => {
      if (seconds[moment]! <= second) passed.set(key, seconds[moment]!);
    });
    return { ...first(), second, by: keys[cut!]!, passed };
  };

  test("the plan before a cut keeps the same contacts as the uninterrupted plan", (): void => {
    const staging = (until?: string): IAutoMovieStaging => scene({
      type: "group", id: "act", ...(until === undefined ? {} : { until: atMoment(until) }),
      statements: [contact("on", "begin", "out"), contact("off", "land", "end")],
    });
    const whole = settle(staging(), first).timed;
    assert.equal(whole.cut, null);
    assert.deepEqual(spans(whole), [[0, 10], [20, 60]]);
    const before = settle(staging("cut"), first).timed;
    assert.equal(before.schedule.seconds[before.cut!]!, 5);
    assert.deepEqual(spans(before), spans(whole));
    assert.deepEqual(spans(settle(staging("cut"), after(before)).timed), [[0, 5]]);
    assert.deepEqual(spans(settle(staging("cut")).timed), [[0, 5]]);
    assert.deepEqual(spans(settle(staging("begin"), first).timed), []);
    assert.deepEqual(spans(settle(staging("out"), first).timed), [[0, 10]]);
  });

  test("a later cut leaves completed decisions in place until it comes", (): void => {
    const staging = scene(
      { type: "group", id: "early", until: atMoment("cut"), statements: [contact("on", "begin", "out")] },
      { type: "group", id: "late", until: atMoment("later"), statements: [contact("off", "land", "end")] },
    );
    const before = settle(staging, first).timed;
    assert.deepEqual(spans(before), [[0, 10], [20, 60]]);
    const between = settle(staging, after(before)).timed;
    assert.equal(between.schedule.seconds[between.cut!]!, 25);
    assert.deepEqual(spans(between), [[0, 5], [20, 60]]);
    assert.deepEqual(between.staging.statements.flatMap(({ cuts }) =>
      Array.from(cuts, (moment) => between.schedule.seconds[moment])), [5]);
    assert.deepEqual(spans(settle(staging, after(between)).timed), [[0, 5], [20, 25]]);
  });

  test("an approach already in progress keeps its future contact until the cut", (): void => {
    const staging = scene({
      type: "group", id: "arrival", until: atMoment("cut"),
      statements: [contact("off", "land", "end", "begin")],
    });
    const before = settle(staging, first).timed;
    assert.equal(before.schedule.seconds[before.cut!]!, 5);
    assert.deepEqual(spans(before), [[20, 60]]);
    assert.deepEqual(spans(settle(staging, after(before)).timed), []);
  });

  test.each([undefined, "begin", "out"] as const)("a goal approached from %s is planned only up to its call-off", (from) => {
    const staging = scene({
      type: "group", id: "stroke", until: atMoment("cut"),
      statements: [{
        ...goalOnPlace("down", atMoment("../land"), onBody("front"), { x: 0, y: -1, z: 0 }),
        ...(from === undefined ? {} : { approach: { from: atMoment(`../${from}`) } }),
      }],
    });
    const before = settle(staging, first).timed;
    if (from === "out") {
      assert.equal(before.cut, null);
      return;
    }
    assert.notEqual(before.cut, null);
    assert.equal(before.schedule.seconds[before.cut!]!, 5);
    const goals = ({ staging, schedule }: ITimed) => staging.statements.flatMap(({ statement, from }) =>
      statement.type === "goal" && from !== -1 ? [schedule.seconds[from]] : [],
    );
    assert.deepEqual(goals(before), [20]);
    assert.deepEqual(goals(settle(staging, after(before)).timed), []);
  });

  test.each(["same", "outer", "inner", "event", "offset"] as const)("the %s cancellation in nested intervals preserves the known prefix", (kind): void => {
    const triggered = kind === "event" || kind === "offset";
    const given = stageOf([cart("beacon", 0), placeBody("spindle", createRowRig("spindle", ["drive"]), {}, true)], [
      momentAt("early", 5), momentAt("late", 7), momentAt("out", 10),
      {
        type: "instant", id: "trigger",
        at: { type: "event", that: { type: "within", within: { least: 1 }, measure: {
          type: "distance", from: TRIAL_WORLD, to: onBody("beacon"), along: { x: 0, y: 0, z: 1 },
        } } },
      },
      { type: "instant", id: "later", bounds: [{ after: atMoment("trigger"), least: 2, most: 2 }] },
      {
        type: "group", id: "outer", until: atMoment(kind === "inner" ? "late" : triggered ? "out" : "early"),
        statements: [{
          type: "group", id: "inner",
          until: atMoment(kind === "event" ? "../trigger" : kind === "offset" ? "../later" : kind === "outer" ? "../late" : "../early"),
          statements: [{
            type: "addition", id: "turn", during: spanOf(atMoment("../../begin"), atMoment("../../out")), ramp: 1,
            on: [{ type: "coordinate", coordinate: { body: "spindle", of: "drive", axis: "turn" }, factor: 8 }],
            law: { type: "keys", curve: { keys: [{ at: atMoment("../../begin"), value: 1 }] } },
          }],
        }],
      },
    ]);
    const readings = (timed: ITimed) => {
      const made = valueOf(layBase(timed));
      const curve = made.added.parts[0]!.curve;
      const value = new Float64Array(curve.width);
      const rate = new Float64Array(curve.width);
      return [2, 3, 4, 4.5, 5].map((t) => {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, t, "left", value, rate, 0);
        return [value[0]!, rate[0]!];
      });
    };
    const original = settle(given, first).timed;
    const decided = (staging: IAutoMovieResolvedStaging): ILeg => {
      const keys = momentKeys(staging);
      const second = kind === "event" ? 5 : 3;
      const by = keys[numberOf(staging, "trigger")]!;
      const passed = new Map<string, number>([[by, second]]);
      keys.forEach((key, index) => {
        if (original.schedule.seconds[index]! <= second) passed.set(key, original.schedule.seconds[index]!);
      });
      return { ...first(), by, second, passed };
    };
    const planned = triggered ? settle(given, decided).timed : original;
    const prior = readings(original);
    const later = triggered ? readings(planned) : prior;
    const full = [[8, 0], [8, 0], [8, 0], [8, 0], [8, 0]];
    const faded = [[8, 0], [8, 0], [8, 0], [4, -12], [0, 0]];
    const evidence = JSON.stringify({ kind, prior, later });
    assert.deepEqual(prior, triggered ? full : faded, evidence);
    if (kind === "event") assert.deepEqual(later, faded, evidence);
    else {
      assert.equal(planned.schedule.seconds[planned.cut!], 5, evidence);
      assert.deepEqual(later, faded, evidence);
    }
  });

  test.each(["natural", "fixed", "unknown", "dependent"])("a %s end sets the ramp of both an axis and a frame without shortening the contact plan", (kind): void => {
    const planned = kind === "natural" || kind === "fixed";
    const given: IAutoMovieStaging = stageOf([cart("front", 0), cart("back", 1), placeBody("mast", createRowRig("mast", ["pivot"]), {}, true)], [
      momentAt("stop", 5), momentAt("out", 10),
      {
        type: "instant", id: "trigger",
        at: {
          type: "event",
          that: { type: "within", within: { least: 1 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody("front"), along: { x: 0, y: 0, z: 1 } } },
        },
      },
      { type: "instant", id: "later", bounds: [{ after: atMoment("trigger"), least: 1, most: 1 }] },
      {
        type: "group", id: "motion",
        ...(kind === "natural" ? {} : { until: atMoment(kind === "fixed" ? "stop" : kind === "unknown" ? "trigger" : "later") }),
        statements: [
          contact("coupled", "begin", "out"),
          {
            type: "addition", id: "moves", during: spanOf(atMoment("../begin"), atMoment(kind === "natural" ? "../stop" : "../out")),
            ramp: 1,
            on: [
              { type: "coordinate", coordinate: { body: "mast", of: "pivot", axis: "turn" }, factor: -12 },
              { type: "frame", frame: onBody("mast", "pivotLink"), in: TRIAL_WORLD, move: { x: 0, y: 0.02, z: 0 } },
            ],
            law: { type: "keys", curve: { keys: [{ at: atMoment("../begin"), value: 1 }] } },
          },
        ],
      },
    ]);
    const { timed } = settle(given, first);
    assert.deepEqual(spans(timed), [[0, 10]]);
    assert.equal(timed.cut === null ? null : timed.schedule.seconds[timed.cut], kind === "fixed" ? 5 : null);
    const { stated } = valueOf(layBase(timed));
    const layer = layAdded(timed, stated, null);
    assert.equal(layAdded(timed, stated, layer), layer);
    const resolved = timed.staging.statements.find(({ statement }) => statement.type === "addition")!;
    assert.equal(timed.schedule.seconds[resolved.to], planned ? 5 : 10);
    assert.equal(timed.schedule.seconds[resolved.moments[1]!], kind === "natural" ? 5 : 10);
    assert.deepEqual(layer.findings, []);
    assert.deepEqual(layer.frames.map(({ target }) => target), [1]);
    assert.equal(layer.parts.length, 1);
    const sample = (curve: IAutoMovieStagedCurve, axis: number, second: number): readonly number[] => {
      const values = new Float64Array(curve.width);
      const rates = new Float64Array(curve.width);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "left", values, rates, 0);
      return [values[axis]!, rates[axis]!];
    };
    const axis = layer.parts[0]!.curve;
    const frame = layer.frames[0]!.move;
    const readings = [4, 4.5, 5].map((second) => [sample(axis, 0, second), sample(frame, 1, second)]);
    for (const [i, [fraction, speed]] of (planned ? [[1, 0], [0.5, -1.5], [0, 0]] : [[1, 0], [1, 0], [1, 0]]).entries()) {
      for (const [j, weight] of [-12, 0.02].entries()) {
        const [value, rate] = readings[i]![j]!;
        const rounding = 16 * Number.EPSILON * Math.abs(weight);
        assert.ok(Math.abs(value! - weight * fraction!) <= rounding, JSON.stringify({ kind, readings }));
        assert.ok(Math.abs(rate! - weight * speed!) <= rounding, JSON.stringify({ kind, readings }));
      }
    }
  });
});

describe("The latest second that a speed at the end of a way allows", (): void => {
  test("one way that must lose its speed takes it from no other", (): void => {
    const alone: number = comes(stage(null));
    assert.ok(alone < 50, `The speed bounds the time, and the cart came at ${alone} s.`);
    // One metre in 20 s can not end at 1 m/s without a halt or a way back.
    near(comes(stage([1, 20])), alone, 1e-9, "The free cart beside one that is too slow");
  });
});

describe("Stated seconds that exclude each other", (): void => {
  /** A moment two seconds behind the first one, which comes at 1 s, and at most some seconds behind the begin. */
  const torn = (most: number): IAutoMovieStaging =>
    stageOf([cart("free", 0)], [
      momentAt("soon", 1),
      {
        type: "instant", id: "late",
        bounds: [{ after: atMoment("soon"), least: 2 }, { after: atMoment("begin"), most }],
      },
      COMES,
      drive("free", 0, 3, "comes"),
    ]);
  const isLate = ({ least }: IAutoMovieResolvedDuration): boolean => least === 2;
  const isComing = ({ prefers }: IAutoMovieResolvedDuration): boolean => prefers === 50;

  test("they are played with one finding, and every way keeps its limits", (): void => {
    const sound = settle(torn(4));
    assert.deepEqual([sound.told, sound.kept], [[], [true]]);
    near(sound.secondBehind(isLate), 3, 1e-9, "The late moment without a contradiction");
    assert.ok(sound.secondBehind(isComing) < 50);

    const both = settle(torn(2));
    assert.deepEqual([both.told.map(([kind]) => kind), both.kept], [["conflict"], [true]]);
    // The bound that is stated last gives way.
    near(both.secondBehind(isLate), 3, 1e-9, "The late moment with a contradiction");
    near(both.secondBehind(isComing), sound.secondBehind(isComing), 1e-9, "The cart, which has no part in the contradiction");
  });
});

describe("The times of a leg that an event has begun", (): void => {
  /** The cart comes a metre far, and something follows on that. */
  const staging: IAutoMovieStaging = stageOf([cart("free", 0)], [
    {
      type: "instant", id: "arrives",
      at: {
        type: "event",
        that: { type: "within", within: { least: 1 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody("free"), along: { x: 0, y: 0, z: 1 } } },
      },
    },
    { type: "instant", id: "follows", bounds: [{ after: atMoment("arrives"), least: 0.5, most: 0.5 }] },
  ]);
  const COME: number = 10 / 3;

  test("an event that no leg has decided never comes, nor does what follows on it", (): void => {
    const first: ILeg = { second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [] };
    for (const { secondOf } of [settle(staging), settle(staging, () => first)]) {
      assert.deepEqual(["arrives", "follows", "end"].map(secondOf), [Infinity, Infinity, 60]);
    }
  });

  test("one that has come keeps its second to the last bit, and what follows counts from it", (): void => {
    const { secondOf } = settle(staging, (read) => {
      const keys: readonly string[] = momentKeys(read);
      const [begin, by] = [keys[numberOf(read, "begin")]!, keys[numberOf(read, "arrives")]!];
      return { second: COME, by, decided: [], passed: new Map([[keys[0]!, 0], [begin, 0], [by, COME]]), curved: new Map(), locks: [] };
    });
    assert.equal(secondOf("arrives"), COME);
    near(secondOf("follows"), COME + 0.5, 1e-9, "What follows on the event");
    assert.equal(secondOf("end"), 60);
  });
});

describe("A way that has more time than its speed at the begin allows", (): void => {
  test("it is played in this time with the nearest course, which is told", (): void => {
    // At 4 m/s it passes 1 m long before 2 s are over, and it does not run back.
    const fast: IAutoMovieStagingStatement = {
      type: "path", id: "fast-drives", during: spanOf(atMoment("begin"), atMoment("soon")), pace: { type: "eased" },
      course: {
        type: "points", frame: onBody("fast"), in: TRIAL_WORLD, attitude: { type: "free" },
        points: [{ place: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 4 } }, { place: { x: 0, y: 0, z: 1 } }],
      },
    };
    const { told, kept, lengths } = settle(stageOf([cart("fast", 0)], [momentAt("soon", 2), fast]));
    assert.ok(told.length > 0);
    assert.ok(told.every(([, place]) => place.startsWith("statements.3")), JSON.stringify(told));
    assert.equal(kept.length, 1);
    near(lengths[0]!, 2, 1e-9, "The time of the fast cart");
  });
});

describe("A stated second that is too short for a movement", (): void => {
  test("it holds, and only the movement without enough time loses its limits and is told", (): void => {
    const { told, kept, lengths } = settle(
      stageOf([cart("hasty", 0), cart("free", 5)], [
        momentAt("soon", 1),
        // From rest over 3 m, with 1 m/s² at most, it takes 2.7 s.
        drive("hasty", 0, 3, "soon", { type: "fastest", acceleration: 1 }),
        COMES,
        drive("free", 5, 3, "comes"),
      ]),
    );
    assert.deepEqual(told, [["conflict", "statements.3"]]);
    assert.deepEqual(kept, [false, true]);
    near(lengths[0]!, 1, 1e-9, "The time of the hasty cart");
  });
});

import type { IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingAddition, IAutoMovieStagingAdditionTarget, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerMotionLoading } from "../../services/AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerMotionStoring } from "../../services/AutoMovieCompilerMotionStoring";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { createTrialReader } from "../test/trial/createTrialReader";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import type { ITrialReader } from "../test/trial/ITrialReader";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { turnBy } from "../test/trial/turnBy";

const { distance } = TRIAL_SETTING.tolerance;
const HEIGHT: number = 0.02;

/** Seconds between the moments too, where nothing was solved on purpose. */
const SECONDS: readonly number[] = Array.from({ length: 41 }, (_, index) => index / 10);

/** Lift the tip in the world: not at all at both ends, and by a height in the middle. */
const lift = (height: number): IAutoMovieStagingAddition => ({
  type: "addition", id: "lifts", during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0,
  law: { type: "keys", curve: { keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("half"), value: 1 }, { at: atMoment("end"), value: 0 }] } },
  on: [{ type: "frame", frame: onBody("arm", "tip"), in: TRIAL_WORLD, move: { x: 0, y: height, z: 0 } }],
});

/** An arm of three hinges about X, bent at rest, which nothing else moves. */
const play = (...more: readonly IAutoMovieStagingStatement[]): ITrialReader => {
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "lifts", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "x", "x"], 0.5, 30), {}, true)],
    statements: [momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4), ...more],
  };
  return createTrialReader(staging);
};
const tipAt = (reader: ITrialReader, second: number): IAutoMovieVector3 => reader.frame("arm", "tip", second).position;

describe("A frame that an addition moves", (): void => {
  test("it goes as far as stated, and to no side between the solved seconds", (): void => {
    const plain: ITrialReader = play();
    const lifted: ITrialReader = play(lift(HEIGHT));
    near(tipAt(lifted, 2).y - tipAt(plain, 2).y, HEIGHT, distance, "the lift in the middle");
    for (const second of SECONDS) {
      const [from, to] = [tipAt(plain, second), tipAt(lifted, second)];
      near(to.x, from.x, distance, `X at ${second} s`);
      near(to.z, from.z, distance, `Z at ${second} s`);
      assert.ok(to.y - from.y > -distance && to.y - from.y < HEIGHT + distance, `the height at ${second} s`);
    }
  });

  test("a wish on the same frame comes before it", (): void => {
    const place: IAutoMovieVector3 = tipAt(play(), 2);
    const { x, y, z } = tipAt(play(goalOnPlace("stays", atMoment("half"), onBody("arm", "tip"), place), lift(HEIGHT)), 2);
    [[x, place.x], [y, place.y], [z, place.z]].forEach(([value, expected], axis) => near(value!, expected!, distance, `axis ${axis} of the tip`));
  });

  test("mixed targets follow the named axes through playback and cancellation", (): void => {
    const [a, b] = ["a", "b"].map((of, i): IAutoMovieStagingAdditionTarget => ({
      type: "coordinate", coordinate: { body: "row", of, axis: "turn" }, factor: i === 0 ? 12 : 8,
    }));
    const spin: IAutoMovieStagingAdditionTarget = {
      type: "frame", frame: onBody("row", "bLink"), in: onBody("arm", "tip"), turn: { x: 10, y: 0, z: 0 },
    };
    const tip: IAutoMovieStagingAdditionTarget = {
      type: "frame", frame: onBody("arm", "tip"), in: onBody("row", "bLink"), move: { x: 0, y: HEIGHT, z: 0 },
    };
    const rest: IAutoMovieVector3 = tipAt(play(), 0);
    const check = (on: IAutoMovieStagingAddition["on"], ramp: number, until?: string): void => {
      const addition: IAutoMovieStagingAddition = { ...lift(HEIGHT), on, ramp };
      const reader = createTrialReader({
        ...TRIAL_SETTING, id: "mixed", end: atMoment("end"),
        bodies: [
          placeBody("arm", createReachRig("arm", ["x", "x", "x"], 0.5, 30), {}, true),
          placeBody("row", createRowRig("row", ["a", "b"]), {}, true),
        ],
        statements: [
          momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
          until === undefined ? addition : { type: "group", id: "short", until: atMoment(until), statements: [addition] },
        ],
      });
      assert.deepEqual(reader.findings, []);
      assert.deepEqual(reader.warnings, []);
      // Both hinges share a requested turn. The shift reads the axes after
      // coordinate additions, before either frame is raised.
      const base: number = (on.includes(a!) ? 12 : 0) + (on.includes(b!) ? 8 : 0);
      const turn: number = on.includes(spin) ? 10 : 0;
      for (const second of [0, 1, 2, 4]) {
        const cancelled: boolean = until !== undefined && reader.moment(until) <= second;
        const weight: number = cancelled || second === 4 ? 0 : second / 2;
        const rate: number = !cancelled && second === 1 ? 0.75 : 0;
        const { x, w } = turnBy("x", base * weight);
        const end = tipAt(reader, second);
        near(end.x, rest.x, distance / 8, "tip X");
        near(end.y, rest.y + HEIGHT * weight * (1 - 2 * x * x), distance / 8, "tip Y");
        near(end.z, rest.z + HEIGHT * weight * 2 * x * w, distance / 8, "tip Z");
        near(reader.frame("row", "bLink", second).rotation.x, turnBy("x", (base + turn) * weight).x, 1e-6, "rotation");
        for (const [name, amplitude] of [["a.turn", on.includes(a!) ? 12 : 0], ["b.turn", on.includes(b!) ? 8 : 0]] as const) {
          near(reader.value("row", name, second), (amplitude + turn / 2) * weight, 1e-5, name);
          near(reader.rate("row", name, second), (amplitude + turn / 2) * rate, 1e-5, name);
        }
      }
    };
    for (const ramp of [0, 0.2]) {
      check([tip], ramp);
      check([spin, tip], ramp);
      check([tip, spin], ramp);
      check([spin, a!, tip], ramp);
      for (const on of [[a!, b!, tip], [tip, a!, b!]]) {
        check(on, ramp);
        if (ramp > 0) for (const until of ["begin", "half"]) check(on, ramp, until);
      }
    }
  });

  test("one of no size changes nothing", (): void => {
    const [plain, same] = [play(), play(lift(0))];
    for (const second of SECONDS) assert.deepEqual(tipAt(same, second), tipAt(plain, second));
  });
});

test("a scheduled fade reaches zero on both sides while an event takes the played state", (): void => {
  const turns = [
    { body: "shaft", of: "pivot", factor: -16, rig: createRowRig("shaft", ["pivot"]) },
    { body: "boom", of: "h0", factor: 24, rig: createReachRig("boom", ["y", "x"], 0.3, 0) },
  ];
  const read = (until?: string) => {
    const addition: IAutoMovieStagingAddition = {
      ...lift(HEIGHT), ramp: 0.5,
      on: turns.map(({ body, of, factor }) => ({ type: "coordinate", coordinate: { body, of, axis: "turn" }, factor })),
    };
    const drive = createDrive([
      ...[2, 5].map((least): IAutoMovieStagingStatement => ({
        type: "instant", id: `past-${least}`,
        at: {
          type: "event", that: {
            type: "within", within: { least },
            measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
          },
        },
      })),
      until === undefined ? addition : { type: "group", id: "overlay", until: atMoment(until), statements: [addition] },
    ]);
    const reader = createTrialReader({
      ...drive,
      bodies: [...drive.bodies.filter(({ id }) => id === "cart"), ...turns.map(({ body, rig }) => placeBody(body, rig, {}, true))],
    });
    const { motion } = reader.compiled;
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(prepared.success);
    const sample = (second: number, side: "left" | "right"): readonly number[] => {
      const pose = prepared.value.read({ second, side, rates: true });
      return turns.flatMap(({ body }) => {
        const placed = pose.bodies[motion.bodies.findIndex(({ id }) => id === body)];
        assert.ok(placed?.type === "present" && placed.rates);
        return [placed.values[0]!, placed.rates[0]!];
      });
    };
    return { reader, sample };
  };
  const whole = read();
  const fixed = read("half");
  const event = read("past-2");
  const absent = read("past-5");
  const second = event.reader.moment("past-2");
  near(second, 2, TRIAL_SETTING.tolerance.time, "the cart crosses the middle");
  const failures: unknown[] = [];
  const compare = (where: string, actual: readonly number[], expected: readonly number[]): void => {
    if (actual.some((value, i) => !(Math.abs(value - expected[i]!) <= 1e-5))) failures.push({ where, actual, expected });
  };
  for (const [name, run] of Object.entries({ whole, fixed, event, absent }))
    if (run.reader.findings.length || run.reader.warnings.length)
      failures.push({ name, errors: run.reader.findings, warnings: run.reader.warnings });
  // The original half-height key interval has its half value and peak slope at one second.
  const middle = turns.flatMap(({ factor }) => [factor / 2, 0.75 * factor]);
  const zero = turns.flatMap(() => [0, 0]);
  for (const side of ["right", "left"] as const) {
    for (const at of [4, 1, 1.75, 2, 1, 3]) compare(`unreached ${at} ${side}`, absent.sample(at, side), whole.sample(at, side));
    for (const at of [1, 1.75]) compare(`before event ${at} ${side}`, event.sample(at, side), whole.sample(at, side));
    compare(`at event ${side}`, event.sample(second, side), whole.sample(second, "left"));
    compare(`before fade ${side}`, fixed.sample(1, side), middle);
    compare(`at fixed end ${side}`, fixed.sample(2, side), zero);
    compare(`after fixed end ${side}`, fixed.sample(3, side), zero);
  }
  const fading = fixed.sample(1.75, "right");
  for (const [i, { factor }] of turns.entries())
    if (!(fading[2 * i]! / factor > 0 && fading[2 * i]! / factor < 0.5 && fading[2 * i + 1]! / factor < 0))
      failures.push({ where: "inside the scheduled half-second fade", fading });
  assert.deepEqual(failures, []);
});

test("a scheduled addition ends at rest through demand, report and detached replay", (): void => {
  const addition: IAutoMovieStagingAddition = {
    ...lift(HEIGHT), ramp: 0.2,
    on: [
      { type: "coordinate", coordinate: { body: "wheel", of: "hub", axis: "turn" }, factor: -20 },
      { type: "coordinate", coordinate: { body: "wheel", of: "spoke", axis: "turn" }, factor: 6 },
    ],
  };
  const input: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "fade", end: atMoment("end"),
    bodies: [
      placeBody("wheel", createRowRig("wheel", ["hub", "spoke"]), {}, true),
      placeBody("idle", createReachRig("idle", ["y", "x"], 0.3, 0), {}, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
      { type: "group", id: "turn", until: atMoment("half"), statements: [addition] },
    ],
  };
  const collect = (narrow: boolean) => {
    const executed: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      assert.ok(compiler.replace([structuredClone(input)]).success);
      const request = { staging: input.id, demand: narrow ? { outputs: [{ body: "wheel" }] } : {} };
      const silent = { ...request, demand: { ...request.demand, report: false } };
      const first = narrow ? compiler.staging.motion(silent) : compiler.staging.compile(request);
      assert.ok(first.success);
      const report = compiler.staging.report(request);
      const compiled = compiler.staging.compile(request);
      const motion = compiler.staging.motion(silent);
      assert.ok(compiled.success && report.success && motion.success);
      assert.deepEqual(compiled.value.report, report.value);
      assert.deepEqual(compiled.warnings, report.warnings);
      assert.deepEqual(compiled.value.motion, motion.value);
      assert.deepEqual(first.value, narrow ? motion.value : compiled.value);
      for (const name of ["played", "report"])
        assert.equal(executed.filter((pass) => pass === `stagingCompilation.${name}`).length, 1, name);
      return compiled.value;
    } finally {
      compiler.close();
    }
  };
  const sample = (motion: IAutoMovieStagedMotion) => {
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(prepared.success);
    const index = motion.bodies.findIndex(({ id }) => id === "wheel");
    return [2, 1, 4, 0, 3, 2].flatMap((second) => (["left", "right"] as const).map((side) => {
      const body = prepared.value.read({ second, side, rates: true }).bodies[index];
      assert.ok(body?.type === "present" && body.rates);
      return { second, side, values: [...body.values], rates: [...body.rates] };
    }));
  };
  const failures: unknown[] = [];
  const full = collect(false);
  const expected = sample(full.motion);
  for (const [variant, result] of [["whole", full], ["selected", collect(true)]] as const) {
    const identity = input.id;
    const stored = AutoMovieCompilerMotionStoring.store({ compilation: result, identity });
    assert.ok(stored.success);
    const restored = AutoMovieCompilerMotionLoading.load({ bytes: stored.value, identity });
    assert.ok(restored.success);
    assert.deepEqual(restored.value, result);
    const replay = sample(restored.value.motion);
    assert.deepEqual(replay, sample(result.motion));
    assert.deepEqual(replay, expected);
    for (const row of replay) {
      const wanted = row.second === 1 ? [-10, 3, -15, 4.5] : [0, 0, 0, 0];
      if ([...row.values, ...row.rates].some((value, i) => !(Math.abs(value - wanted[i]!) <= 1e-5)))
        failures.push({ variant, ...row, wanted });
    }
  }
  assert.deepEqual(failures, []);
});

test("only the chosen group can schedule a fade from a crossing that has happened", (): void => {
  const taken = (least: number) => {
    const crossing = atMoment("crossing");
    const crest = atMoment("crossing", 1);
    const beyond = (value: number) => ({
      type: "within", within: { least: value },
      measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
    } as const);
    const turn: IAutoMovieStagingAddition = {
      type: "addition", id: "turn",
      during: spanOf(crossing, atMoment("end")), ramp: 0.2,
      law: { type: "keys", curve: { keys: [
        { at: crossing, value: 0 }, { at: crest, value: 1 }, { at: atMoment("end"), value: 0 },
      ] } },
      on: [{ type: "coordinate", coordinate: { body: "dial", of: "needle", axis: "turn" }, factor: 30 }],
    };
    const drive = createDrive([
      { type: "instant", id: "crossing", at: { type: "event", that: beyond(2) } },
      {
        type: "choice", id: "response", at: crossing,
        groups: [
          { id: "short", when: beyond(least), statements: [
            { type: "group", id: "limited", until: crest, statements: [turn] },
          ] },
          { id: "whole", statements: [turn] },
        ],
      },
    ]);
    const compiler = new AutoMovieCompiler();
    try {
      const stage = {
        ...drive,
        bodies: [...drive.bodies.filter(({ id }) => id === "cart"), placeBody("dial", createRowRig("dial", ["needle"]), {}, true)],
      };
      assert.ok(compiler.replace([stage]).success);
      const compiled = compiler.staging.compile({ staging: stage.id });
      assert.ok(compiled.value);
      return compiled;
    } finally {
      compiler.close();
    }
  };
  const failures: unknown[] = [];
  for (const [branch, result] of [["short", taken(1)], ["whole", taken(3)]] as const) {
    if (!result.success || result.warnings?.length)
      failures.push({ branch, errors: result.success ? [] : result.errors, warnings: result.warnings });
    const { motion, report } = result.value!;
    const paths = report.statements.map(({ statement }) => statement.path)
      .filter((path) => path[0] === "response" && path.at(-1) === "turn");
    const wanted = branch === "short" ? ["response", branch, "limited", "turn"] : ["response", branch, "turn"];
    if (paths.length !== 1 || paths[0]!.join("/") !== wanted.join("/")) failures.push({ branch, paths });
    const start = motion.instants.find(({ statement }) => statement.path.at(-1) === "crossing")?.second;
    assert.ok(typeof start === "number");
    near(start, 2, TRIAL_SETTING.tolerance.time, "the crossing time");
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(prepared.success);
    const index = motion.bodies.findIndex(({ id }) => id === "dial");
    for (const side of ["left", "right"] as const)
      for (const [second, angle, rate] of [
        [start + 1, branch === "short" ? 0 : 30, 0],
        [start - 0.1, 0, 0], [start + 0.5, 15, 45], [start, 0, 0],
      ] as const) {
        const body = prepared.value.read({ second, side, rates: true }).bodies[index];
        assert.ok(body?.type === "present" && body.rates);
        if (!(Math.abs(body.values[0]! - angle) <= 1e-5 && Math.abs(body.rates[0]! - rate) <= 1e-5))
          failures.push({ branch, side, second, angle, rate, actual: [body.values[0], body.rates[0]] });
      }
  }
  assert.deepEqual(failures, []);
});

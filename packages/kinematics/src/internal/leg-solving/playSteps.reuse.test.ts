import { nclose } from "@automovie/config";
import type {
  IAutoMovieInstantNamed,
  IAutoMovieResolvedBody,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { drawRig } from "../test/drawRig";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ILegAsked } from "./ILegAsked";
import type { IOpenedLeg } from "./IOpenedLeg";
import type { ITimed } from "./ITimed";
import { playSteps } from "./playSteps";

test("the retained contact check distinguishes an unproved gap from a measured miss and a proved hold", () => {
  const run = (width: number, move: number, beside?: AutoMovieKinematicsStepPlaying.ILooks, end?: number) => {
    const bound = (offset: number) => ({ keys: [
      { at: atMoment("begin"), value: offset, rate: 0 },
      { at: atMoment("mid"), value: offset + move / 2, rate: 0 },
      { at: atMoment("end"), value: offset + move, rate: 0 },
    ] });
    return withTimed({
      ...TRIAL_SETTING, id: "bearing", end: atMoment("end"),
      bodies: [placeBody("post", drawRig([-1]), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 1 / 30), momentAt("mid", 1 / 60),
        {
          type: "relation", id: "pin", meet: "frames", a: { type: "world" }, b: onBody("post"),
          during: spanOf(atMoment("begin"), atMoment("end")),
          hold: { x: { type: "bounded", least: bound(-width), most: bound(width) } },
        },
      ],
    }, (timed) => {
      const told: Parameters<ITimed["passes"]["tell"]>[] = [];
      const result = AutoMovieKinematicsStepPlaying.play({
        ...timed, passes: { ...timed.passes, tell: (...args) => told.push(args) },
      }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null,
      end === undefined ? null : {
        open: (): IOpenedLeg => ({
          moment: 0, bodies: new Set(timed.staging.bodies.keys()), state: null, finished: null, loose: [],
        }),
        ends: () => end,
      }, null, beside);
      assert.equal(result.type, "played");
      const gaps = told.filter(([one]) => one.kind === "undecided" && one.reason.includes("between readings"));
      return { checked: result.checked, looks: result.looks, gaps };
    });
  };
  // Coincident moving limits leave no interval of strict order for the bound.
  const first = run(0, 0.0001);
  assert.deepEqual(first.checked.violations, []);
  assert.deepEqual(first.checked.untested, []);
  assert.deepEqual(first.gaps.map(([one, second]) => [one.severity, one.segments, one.value, second]), [
    ["warning", ["statements", 3], [0, 1 / 30], 0],
  ]);
  assert.deepEqual(run(0, 0.0001, first.looks, 1 / 40).gaps.map(([one]) => one.value), [[0, 1 / 40]]);
  assert.deepEqual(run(0, 0.0001, first.looks).gaps, first.gaps);
  const proved = run(0.001, 0.0001, first.looks);
  assert.deepEqual(proved.gaps, []);
  assert.deepEqual(proved.checked.violations, []);
  const missed = run(0.001, 0.02, proved.looks);
  assert.ok(missed.checked.violations.some(({ of }) => of.type === "statement" && of.statement.path[0] === "pin"));
  assert.deepEqual(run(0, 0.0001, missed.looks).gaps, first.gaps);
});

interface IProgress {
  readonly first: number;
  readonly count: number;
  readonly calls: readonly ITimed[];
}

/** Drive alone, or hand the moving carrier's top frame to another body halfway through. */
function trace(replace: boolean): IProgress {
  const half: IAutoMovieInstantNamed = atMoment("half");
  const drive: IAutoMovieStaging = createDrive(replace ? [{
    type: "replace", id: "handoff", at: half, ends: ["cart"],
    begins: [{ body: "replacement", at: onBody("cart", "top") }],
  }] : []);
  const box: IAutoMovieStagingBody = drive.bodies[2]!;
  const stage: IAutoMovieStaging = {
    ...drive,
    bodies: [
      drive.bodies[0]!, box,
      ...(replace ? [{ id: "replacement", fixed: true, rig: box.rig }] : []),
    ],
    statements: drive.statements.map((one: IAutoMovieStagingStatement): IAutoMovieStagingStatement =>
      replace && one.type === "path" ? { ...one, during: spanOf(atMoment("begin"), half) } : one,
    ),
  };
  return withTimed(stage, (timed: ITimed): IProgress => {
    let reads: number = 0;
    const steps: AutoMovieKinematicsStretchOrder.IStep[] = timed.steps.slice();
    for (const [index, step] of timed.steps.entries())
      Object.defineProperty(steps, index, { get(): AutoMovieKinematicsStretchOrder.IStep { ++reads; return step; } });
    const calls: ITimed[] = [];
    let first: number = 0;
    const result: ReturnType<typeof playSteps> = playSteps({ ...timed, steps }, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null, {
      open(): IOpenedLeg {
        reads = 0;
        return { moment: 0, bodies: new Set(stage.bodies.keys()), state: null, finished: null, loose: [] };
      },
      ends({ timed: at, done }: ILegAsked.IProgress): number {
        if (!calls.length) first = reads;
        assert.equal(done.size, calls.length);
        calls.push(at);
        return at.schedule.seconds[1]!;
      },
    });
    assert.equal(result.type, "played");
    assert.deepEqual(result.checked.violations, []);
    assert.equal(calls.length, steps.length + 1);
    if (replace) {
      const start: IAutoMovieResolvedBody.IStart = calls.at(-1)!.staging.bodies.at(-1)!.start!;
      assert.ok(nclose(start.place.position.z, 4, stage.tolerance.distance));
      assert.ok(nclose(start.place.position.y, 0.1, stage.tolerance.distance));
    }
    return { first, count: steps.length, calls };
  });
}

test("a requested leg visits steps once before its first progress report", (): void => {
  for (const replace of [false, true]) {
    const { first, count }: IProgress = trace(replace);
    assert.equal(first, count);
  }
});

test("a leg reuses its clock between steps and exposes each new start", (): void => {
  const plain: IProgress = trace(false);
  const handoff: IProgress = trace(true);
  assert.equal(new Set(plain.calls).size, 1);
  assert.equal(new Set(handoff.calls).size, 2);
  assert.notEqual(handoff.calls.at(-2), handoff.calls.at(-1));
});

test.each([4, 8])("%i rests change the initial placement without rebuilding every step", (count) => {
  const bodies = Array.from({ length: count }, (_, index) => placeBody("box" + index, drawRig([-1])));
  const run = (rest: boolean) => withTimed({
    ...TRIAL_SETTING, id: "rests", end: atMoment("end"), bodies,
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...bodies.map(({ id }) => ({
        type: "relation" as const, meet: "frames" as const, id: "rest" + id,
        a: { type: "world" as const }, b: onBody(id), during: spanOf(atMoment("begin")),
        hold: { x: rest ? { type: "rested" as const } : { type: "held" as const, value: 0 } },
      })),
    ],
  }, (timed) => {
    let stretches = 0;
    let statements = 0;
    let placed = 0;
    const rows: number[] = [];
    const spans: number[] = [];
    const steps = timed.steps.map((step) => ({
      ...step,
      get stretches() { ++stretches; return step.stretches; },
    }));
    const durations = new Proxy(timed.staging.durations, {
      get(target, key, receiver) {
        if (key === "entries") ++statements;
        return Reflect.get(target, key, receiver);
      },
    });
    const input = {
      ...timed, steps, staging: { ...timed.staging, durations },
      passes: {
        ...timed.passes,
        placeContacts: (...args: Parameters<ITimed["passes"]["placeContacts"]>) => {
          ++placed;
          const [unit, props] = args;
          const statements = props.staging.statements.map((one, number) => ({
            ...one, get from() {
              if (one.statement.type === "relation") spans.push(number);
              return one.from;
            },
          }));
          const result = timed.passes.placeContacts(unit, { ...props, staging: { ...props.staging, statements } });
          rows.push(...result.value.map(({ statement }) => statement));
          return result;
        },
      },
    };
    const result = playSteps(input, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null);
    assert.equal(result.type, "played");
    assert.equal(placed, rest ? count : 0);
    const necessary = rest ? bodies.map((_, index) => index + 2) : [];
    assert.deepEqual(rows.slice().sort((a, b) => a - b), necessary);
    assert.deepEqual(spans.slice().sort((a, b) => a - b), necessary);
    return { stretches, statements, checked: result.checked };
  });
  const fixed = run(false);
  const active = run(true);
  assert.deepEqual(active.checked.violations, fixed.checked.violations);
  assert.deepEqual(active.checked.violations, []);
  assert.ok(active.stretches <= fixed.stretches + count && active.statements <= fixed.statements,
    JSON.stringify([fixed.stretches, active.stretches, fixed.statements, active.statements]));
});

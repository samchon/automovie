import type {
  IAutoMovieResolvedStatement,
  IAutoMovieStagingGoal,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { AutoMovieKinematicsStatementResolving } from "../../services/AutoMovieKinematicsStatementResolving";
import { EXCAVATOR_DIGS_STAGING } from "../test/EXCAVATOR_DIGS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";

test.each([
  ["walker", "tip-0", stageSixLegged([])],
  ["excavator", "teeth", EXCAVATOR_DIGS_STAGING],
] as const)("a shared release keeps a single arrival on %s", (body, frame, scene) => {
  const goal: IAutoMovieStagingGoal = {
    type: "goal", id: "reach",
    when: { type: "interval", from: atMoment("arrival"), to: atMoment("release"), atCoincidence: "moment" },
    aim: { type: "frame", frame: { type: "body", body, frame }, in: { type: "world" } },
    approach: { from: atMoment("start") },
  };
  const bind = (delay: number) => {
    const statements: IAutoMovieStagingStatement[] = [
      momentAt("start", 0), goal,
      { type: "instant", id: "release", bounds: [{ after: atMoment("next"), least: 0, most: 0 }] },
      { type: "instant", id: "next", bounds: [{
        after: atMoment("arrival"), least: 0, exactZero: true,
        prefers: { type: "sum", terms: [{ value: delay }] },
      }] },
      momentAt("arrival", 1),
    ];
    return acceptStaged(readStaged({ ...scene, statements, end: atMoment("release") }));
  };
  const point = bind(0);
  const assertPoint = (resolved: IAutoMovieResolvedStatement): void => {
    assert.equal(resolved.from, resolved.to);
    assert.equal(resolved.moments[0], resolved.moments[1]);
    assert.ok(resolved.statement.type === "goal");
    assert.deepEqual(resolved.statement.when, { type: "moment", at: atMoment("arrival") });
  };
  assertPoint(point.statements[1]!);
  const ask = AutoMovieKinematicsStatementResolving.prepare(point);
  assertPoint(acceptStaged(ask(goal)));
  const times = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
    moments: point.moments, durations: point.durations, tolerance: scene.tolerance.time,
    events: [], wanted: [], cuts: [],
  }));
  assert.equal(times.seconds[point.statements[1]!.from], 1);
  const held = bind(0.4);
  const stay = held.statements[1]!;
  assert.notEqual(stay.from, stay.to);
  assert.ok(held.durations.some(({ from, to, least }) =>
    from === stay.from && to === stay.to && least === scene.tolerance.time));
  assert.ok(held.durations.some(({ from, to, least }) =>
    from === held.statements[0]!.from && to === stay.from && least === scene.tolerance.time));
  assertPoint(acceptStaged(ask(goal)));
  assert.equal(goal.when.type, "interval");
});

test("a cut owns the single goal while an ordinary interval still needs time", () => {
  const goal: IAutoMovieStagingGoal = {
    type: "goal", id: "hold",
    when: { type: "interval", from: atMoment("arrival"), to: atMoment("release") },
    aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-1" }, in: { type: "world" } },
  };
  const marks = [momentAt("arrival", 1), momentAt("release", 1), momentAt("cut", 0.75)];
  const strict = acceptStaged(readStaged(stageSixLegged([...marks, goal])));
  const ordinary = strict.statements.at(-1)!;
  assert.ok(strict.durations.some(({ from, to, least }) =>
    from === ordinary.from && to === ordinary.to && least === strict.staging.tolerance.time));
  assert.ok(goal.when.type === "interval");
  const staged = acceptStaged(readStaged(stageSixLegged([...marks, {
    type: "group", id: "act", until: atMoment("cut"),
    statements: [{ ...goal, when: { ...goal.when, atCoincidence: "moment" } }],
  }])));
  const point = staged.statements.at(-1)!;
  assert.equal(point.from, point.to);
  assert.notEqual(point.from, staged.statements[0]!.from);
  assert.deepEqual([...point.cuts], [staged.statements[2]!.from]);
  assert.deepEqual([...point.moments], [staged.statements[0]!.from, staged.statements[0]!.from]);
});

test("trial groups resolve their own release without borrowing the other group's tie", () => {
  const alternative = (delay: number): readonly IAutoMovieStagingStatement[] => [
    {
      type: "goal", id: "reach",
      when: { type: "interval", from: atMoment("arrival"), to: atMoment("release"), atCoincidence: "moment" },
      aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-2" }, in: { type: "world" } },
    },
    { type: "instant", id: "release", bounds: [{ after: atMoment("arrival"), least: delay, most: delay }] },
  ];
  const stage = acceptStaged(readStaged(stageSixLegged([
    momentAt("start", 0), momentAt("arrival", 1), {
      type: "choice", id: "take", at: atMoment("start"), groups: [
        {
          id: "one", statements: alternative(0),
          when: {
            type: "within", within: { most: 1 },
            measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "ground", frame: "top" } },
          },
        },
        { id: "two", statements: alternative(0.25) },
      ],
    },
  ])));
  const [first, second] = stage.choices[0]!.groups;
  assert.equal(first![0]!.from, first![0]!.to);
  assert.notEqual(second![0]!.from, second![0]!.to);
  assert.deepEqual(stage.statements.map(({ statement }) => statement.id), ["start", "arrival"]);
});

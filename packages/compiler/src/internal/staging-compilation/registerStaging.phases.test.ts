import type { IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { momentAt } from "../test/trial/momentAt";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";

test("moving one landing preserves fresh sided motion and loads on the neighbouring walk", () => {
  const walk = stageLimbWalk("flat", "walk");
  const group = walk.statements[2]!;
  assert.equal(group.type, "group");
  const actor = walk.bodies[1]!;
  const rig = actor.rig;
  assert.equal(rig.type, "rig");
  // Both walks use the same fixed floor. No clearance couples their trajectories.
  // Rename only the actor references in the second group's declaration.
  const neighbour: typeof group = JSON.parse(JSON.stringify(group, (_, value: unknown) =>
    value === "a" ? "other" : value));
  const pair = (landing: number): IAutoMovieStaging => ({
    ...walk, bodies: [...walk.bodies, { ...actor, id: "other", rig: { ...rig, id: "second-rig" } }],
    statements: [...walk.statements.slice(0, 2), {
      ...group,
      statements: group.statements.map((part) =>
        part.id === "land1" ? momentAt("land1", landing) : part),
    }, { ...neighbour, id: "beside" }],
  });
  const open = (calls: string[]) => new AutoMovieCompiler({
    brands: types,
    observe({ name, type }) {
      if (type === "execute" || type === "service") calls.push(name);
    },
  });
  const request = { staging: walk.id };
  const capture = (compiler: AutoMovieCompiler) => {
    const answer = compiler.staging.compile(request);
    assert.ok(answer.value);
    const { motion, report } = answer.value;
    const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    const loads = compiler.staging.prepareLoads(request);
    assert.ok(player.success && loads.value);
    const reader = loads.value;
    const stance = report.statements.find((row) => row.statement.path.join("/") === "walk/leftStep");
    assert.ok(stance?.answers.length);
    const cut = stance.answers[0]!.interval.start;
    const cuts = [0.95, 0.9].flatMap((second) => [second + 1e-6, second, second - 1e-6]);
    const samples = () => [1, ...cuts, 0.925, 0.7, 0.5, 0.95].flatMap((second) =>
      (["left", "right"] as const).map((side) => {
        const at = { second, side, rates: true };
        const body = player.value.read(at).bodies[2]!;
        assert.equal(body.type, "present");
        return structuredClone({ body, loads: reader.read(at) });
      }));
    return { cut, answer, findings: [player.warnings, { ...loads, value: null }], samples };
  };
  const events: string[] = [];
  const readers: (() => void)[] = [];
  {
    using compiler = open(events);
    for (const landing of [0.9, 0.95, 0.9]) {
      const trial = pair(landing);
      events.length = 0;
      const admitted = compiler.replace([trial]);
      assert.ok(admitted.success, JSON.stringify(admitted.success || admitted.errors));
      const actual = capture(compiler);
      const cold: string[] = [];
      using fresh = open(cold);
      assert.ok(fresh.replace([structuredClone(trial)]).success);
      const expected = capture(fresh);
      assert.ok(Math.abs(actual.cut - landing) < 1e-12);
      const samples = expected.samples();
      assert.deepEqual(actual.samples(), samples);
      assert.deepEqual(actual.findings, expected.findings);
      assert.deepEqual(actual.answer, expected.answer);
      for (const pass of ["pose", "check", "base", "times", "motion"]) {
        const count = (rows: string[]) => rows.filter((name) => name === "stagingCompilation." + pass).length;
        assert.ok(count(cold) > 0, pass);
        assert.ok(count(events) <= count(cold), pass);
      }
      events.length = 0;
      assert.deepEqual(compiler.staging.compile(request), expected.answer);
      assert.deepEqual(actual.samples(), samples);
      assert.deepEqual(events, []);
      readers.push(() => assert.deepEqual(actual.samples(), samples));
    }
  }
  for (const replay of readers) replay();
});

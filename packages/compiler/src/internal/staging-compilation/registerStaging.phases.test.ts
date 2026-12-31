import type { IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createLimbWalker } from "../test/trial/createLimbWalker";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";

// Keep the floor in world space. Translate each authored point independently
// so the offsets of the two feet retain their actual binary64 rounding.
function oneStep(shift: number): IAutoMovieStaging {
  const floor = onBody("ground", "floor");
  const start = atMoment("start");
  const off = atMoment("off1");
  const land = atMoment("land1");
  const root = (z: number) => ({
    rotation: TRIAL_ORIGIN.rotation,
    position: { x: 2 + shift, y: Math.sqrt(0.8 * 0.8 - z * z) - 0.8, z },
  });
  const sole = (side: "left" | "right", x: number) => ({
    ...meetAt(
      side + "In", spanOf(start, side === "left" ? off : land),
      offsetFrom(floor, { x: x + shift, y: 0, z: 0 }), onBody("a", side + "Sole"),
    ),
    friction: 0.8,
  });
  return {
    ...TRIAL_SETTING, id: "one-step", end: atMoment("last"),
    tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.001 },
    bodies: [placeGround(), placeBody("a", createLimbWalker("flat"), { place: root(0) })],
    statements: [
      momentAt("begin", 0), momentAt("last", 1),
      {
        type: "group", id: "walk",
        statements: [
          momentAt("start", 0.4), momentAt("off1", 0.5), momentAt("high1", 0.7), momentAt("land1", 0.9),
          goalOnPlace("swing1", atMoment("high1"), onBody("a", "leftFoot"), { x: 2.1 + shift, y: 0.14, z: 0.15 }),
          baseOf("travel", "a", spanOf(start, land), [], {
            root: { in: TRIAL_WORLD, keys: [
              { at: start, place: root(0) }, { at: off, place: root(0) }, { at: land, place: root(0.15) },
            ] },
          }),
          sole("left", 2.1), sole("right", 1.9),
        ],
      },
    ],
  };
}

test("#9195 a step moved along a fixed floor agrees with a fresh solve at each placement and undo", () => {
  const request = { staging: "one-step" };
  let poses = 0;
  using session = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" && name === "stagingCompilation.pose") ++poses;
    },
  });
  const capture = (compiler: AutoMovieCompiler, staging: IAutoMovieStaging) => {
    assert.ok(compiler.replace([staging]).success);
    const answer = compiler.staging.compile(request);
    assert.ok(answer.success);
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: answer.value.motion });
    assert.ok(prepared.success);
    const samples = Array.from({ length: 41 }, (_, index) =>
      (["left", "right"] as const).map((side) =>
        structuredClone(prepared.value.read({ second: index / 40, side, rates: true }).bodies)));
    return { answer, warnings: prepared.warnings, samples };
  };
  for (const shift of [0, 1.5, 2.1, 8, 2.1, 0]) {
    let freshPoses = 0;
    using cold = new AutoMovieCompiler({
      capacity: 0,
      observe({ type, name }) {
        if (type === "execute" && name === "stagingCompilation.pose") ++freshPoses;
      },
    });
    const expected = capture(cold, oneStep(shift));
    poses = 0;
    const actual = capture(session, oneStep(shift));
    assert.deepEqual(actual, expected);
    // Inspect both sides of lift-off, where a translated previous answer
    // differed from a fresh solve in the original 2.1 metre counterexample.
    for (const [ground, actor] of actual.samples[20]!) {
      assert.ok(ground?.type === "present" && actor?.type === "present" && actor.rates);
      assert.equal(ground.frames[0], 0);
      assert.ok(actor.values.length > 0 && actor.rates.length === actor.values.length);
      near(actor.frames[0]!, 2 + shift, 0.001, "world x at lift-off");
    }
    const solved = poses;
    assert.ok(freshPoses > 0 && solved <= freshPoses);
    assert.deepEqual(session.staging.compile(request), actual.answer);
    assert.equal(poses, solved);
  }
});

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

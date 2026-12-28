import type {
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  type AutoMovieKinematicsMotionDemand,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsStagingPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { registerPasses } from "./registerPasses";

/** All that can be asked of a staging, in a session of its own that counts the parts it runs. */
function open() {
  const events: string[] = [];
  const db = createDatabase({ observe: ({ type, name }) => void events.push(`${type} ${name}`) });
  const operations = AutoMovieCompilerStagingCompilation.open({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: (_context, { id }) => ({
      success: false, value: null,
      errors: [AutoMovieKinematicsFindingPlacing.write({ kind: "reference", segments: [], value: id, expected: "", reason: `no rig ${id}`, fix: "" })],
    }),
  });
  return {
    ask: <Value>(question: (context: Parameters<typeof operations.motion>[0], all: typeof operations) => Value): Value =>
      read(db, (context) => question(context, operations)),
    /** How often a part ran. */
    count: (part: string): number => events.filter((one) => one === `execute stagingCompilation.${part}`).length,
    close: (): void => db.close(),
  };
}

function play(motion: IAutoMovieStagedMotion, second: number): IAutoMovieStagedSample["bodies"] {
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  return player.value.read({ second, side: "left", rates: true }).bodies;
}

function firstValue(motion: IAutoMovieStagedMotion, second: number, body: number): number {
  const sample = play(motion, second)[body];
  assert.ok(sample?.type === "present");
  return sample.values[0]!;
}

describe("What is asked of a staging", (): void => {
  test("one motion serves every question, and a report is made when one asks for it", (): void => {
    const session = open();
    try {
      const staging = createRidingBarrier();
      const quiet = { staging, demand: { report: false } };
      const motion = session.ask((context, { motion }) => motion(context, quiet));
      const prepared = session.ask((context, { prepareLoads }) => prepareLoads(context, quiet));
      const loads = session.ask((context, { loads }) => loads(context, { ...quiet, second: 1, side: "right" }));
      const bare = session.ask((context, { compile }) => compile(context, quiet));
      assert.ok(motion.success && prepared.success && loads.success && bare.success);
      assert.ok(bare.value.report.statements.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "untested")));
      assert.deepEqual([session.count("played"), session.count("report")], [1, 0]);

      const report = session.ask((context, all) => all.report(context, { staging }));
      const whole = session.ask((context, { compile }) => compile(context, { staging }));
      assert.ok(report.success && whole.success);
      assert.deepEqual(report.value, whole.value.report);
      assert.ok(report.value.statements.some(({ answers }) => answers.some(({ outcome }) => outcome.type === "met")));
      for (const { digest } of [bare.value.motion, whole.value.motion]) assert.equal(digest, motion.value.digest);
      assert.deepEqual([session.count("played"), session.count("report")], [1, 1]);

      assert.ok(session.ask((context, all) => all.motion(context, { staging, demand: { outputs: [{ body: "cart" }] } })).success);
      assert.equal(session.count("played"), 2);
    } finally {
      session.close();
    }
  });

  test("a wish of a body that nobody reads is not solved, and a demand of it is", (): void => {
    const [BARRIER, CART] = [1, 2];
    const ask = (demand: boolean, outputs: readonly string[]) => {
      const session = open();
      try {
        const answer = session.ask((context, { motion }) =>
          motion(context, { staging: createRidingBarrier({ demand }), demand: { outputs: outputs.map((body) => ({ body })) } }));
        assert.ok(answer.success);
        return { motion: answer.value, solves: session.count("pose") };
      } finally {
        session.close();
      }
    };
    const both = ask(false, ["cart", "barrier"]);
    const wished = ask(false, ["barrier"]);
    const demanded = ask(true, ["barrier"]);
    for (const { motion } of [both, wished, demanded]) {
      assert.ok(Math.abs(firstValue(motion, 1, BARRIER) - 30) <= 0.1);
      assert.deepEqual(play(motion, 1)[BARRIER], play(both.motion, 1)[BARRIER]);
    }
    for (const { motion } of [both, demanded]) assert.ok(Math.abs(firstValue(motion, 1, CART) - 20) <= 0.1);
    assert.equal(firstValue(wished.motion, 1, CART), 0);
    assert.ok(wished.solves > 0 && wished.solves < both.solves, `${wished.solves} of ${both.solves}`);
    assert.equal(demanded.solves, both.solves);
  });

  test("a fault of a body that nobody reads is told at its place beside the motion", (): void => {
    const staging = createRidingBarrier();
    const wrong: IAutoMovieStagingStatement = {
      type: "goal", id: "wrong", when: { type: "moment", at: atMoment("half") },
      aim: { type: "measure", measure: { type: "coordinate", coordinate: { body: "cart", of: "sail", axis: "turn" } }, within: { least: 0, most: 0 } },
    };
    const session = open();
    try {
      const answer = session.ask((context, { motion }) =>
        motion(context, { staging: { ...staging, statements: [...staging.statements, wrong] }, demand: { outputs: [{ body: "barrier" }] } }));
      assert.ok(!answer.success && answer.value !== null);
      assert.deepEqual(answer.errors.map(({ segments }) => segments.slice(0, 2)), [["statements", staging.statements.length]]);
      assert.ok(Math.abs(firstValue(answer.value, 1, 1) - 30) <= 0.1);
    } finally {
      session.close();
    }
  });

  test("a motion that is read up to a second ends there and is the same before it", (): void => {
    // The ball flies and the barrier turns until 2 s, and the staging ends at 4 s.
    const staging = createBarrierStaging({ angle: 40, end: 4 });
    const session = open();
    try {
      const upTo = (horizon?: number): IAutoMovieStagedMotion => {
        const answer = session.ask((context, { motion }) => motion(context, { staging, demand: horizon === undefined ? {} : { horizon } }));
        assert.ok(answer.success);
        return answer.value;
      };
      const whole = upTo();
      assert.deepEqual([0, 1.5, 99].map((second) => upTo(second).interval), [{ start: 0, end: 0 }, { start: 0, end: 1.5 }, whole.interval]);
      const [cut, full] = [play(upTo(1.5), 1), play(whole, 1)];
      const [ball, barrier] = cut;
      assert.ok(ball?.type === "present" && barrier?.type === "present");
      // It leaves 1 m with 6 m/s against 9.81 m/s2.
      assert.ok(Math.abs(ball.frames[1]! - (1 + 6 - 9.81 / 2)) <= 0.001, `${ball.frames[1]} m`);
      assert.deepEqual(cut, full);
    } finally {
      session.close();
    }
  });

  test("the loads of a staging whose body has no rig come with that fault", (): void => {
    const base = createBarrierStaging();
    const staging: IAutoMovieStaging = { ...base, bodies: [...base.bodies, { id: "ghost", rig: { type: "reference", target: "rig", id: "ghost" } }] };
    const session = open();
    try {
      const { ahead, prepared, loads } = session.ask((context, all) => {
        const prepared = all.prepareLoads(context, { staging });
        const loads = all.loads(context, { staging, second: 1, side: "right" });
        return { prepared, loads, ahead: prepared.value?.read({ second: 1, side: "right" }) };
      });
      for (const { success } of [prepared, loads]) assert.equal(success, false);
      for (const answer of [prepared, loads]) assert.ok(!answer.success && answer.errors.some(({ kind, segments }) => kind === "reference" && segments[1] === base.bodies.length));
      assert.ok(loads.value !== null);
      assert.deepEqual(loads.value, ahead);
    } finally {
      session.close();
    }
  });

  test("every correction is laid on knowing what is read, and one that fails is told beside the motion", (): void => {
    const db = createDatabase();
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    const demands: (AutoMovieKinematicsMotionDemand.IDemand | null)[] = [];
    const compile = (fails: boolean) => read(db, (context) => {
      const passes = register(context);
      return AutoMovieKinematicsStagingPlaying.play({
        passes: {
          ...passes,
          foldMotion: (props) => {
            demands.push(props.demand);
            return fails
              ? { success: false, value: null, errors: [AutoMovieKinematicsFindingPlacing.write({ kind: "unsupported", segments: [], value: null, expected: "", reason: "no fold", fix: "" })] }
              : passes.foldMotion(props);
          },
        },
        staging: createRidingBarrier(), continues: null, demand: { outputs: [{ body: "barrier" }] }, rig: () => assert.fail("Every rig is stated in place."),
      });
    });
    try {
      assert.ok(compile(false).success);
      assert.ok(demands.length > 0);
      // The barrier and the sledge that bears it, and not the cart beside them.
      for (const demand of demands) assert.deepEqual([...new Set(demand?.unknowns.map(({ unknown }) => unknown.body))].sort(), [0, 1]);
      const failed = compile(true);
      assert.ok(!failed.success && failed.value !== null);
      assert.ok(failed.errors.some(({ reason }) => reason === "no fold"));
    } finally {
      db.close();
    }
  });

  test("STG-2 staging.report shares played, report and compilation records while motion skips report", (): void => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    const count = (name: string): number => runs.filter((item) => item === name).length;
    const base = createRidingBarrier();
    assert.ok(compiler.replace([base]).success);

    const motion = compiler.staging.motion({ staging: base.id });
    assert.ok(motion.success);
    assert.equal(count("stagingCompilation.played"), 1);
    assert.equal(count("stagingCompilation.compilation"), 0);
    assert.equal(count("stagingCompilation.report"), 0);

    // Asking for the standalone report reuses `played` and records one shared `compilation` + `report`.
    const standalone = compiler.staging.report({ staging: base.id });
    assert.ok(standalone.success);
    assert.equal(count("stagingCompilation.played"), 1);
    assert.equal(count("stagingCompilation.report"), 1);
    assert.equal(count("stagingCompilation.compilation"), 1);

    // Warm repeat of report executes zero queries.
    const beforeWarm = runs.length;
    assert.deepEqual(compiler.staging.report({ staging: base.id }), standalone);
    assert.equal(runs.length, beforeWarm);

    // Subsequent compile reuses `played`, `stagingCompilation.report`, and `stagingCompilation.compilation`.
    const full = compiler.staging.compile({ staging: base.id });
    assert.ok(full.success);
    assert.equal(count("stagingCompilation.played"), 1);
    assert.equal(count("stagingCompilation.report"), 1);
    assert.equal(count("stagingCompilation.compilation"), 1);
    assert.deepEqual(full.value.report, standalone.value);

    // Fresh session parity and missing-staging attribution to `staging.report`.
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.replace([base]).success);
    assert.deepEqual(standalone, fresh.staging.report({ staging: base.id }));
    const missing = compiler.staging.report({ staging: "absent" });
    assert.equal(missing.success, false);
    assert.equal(missing.value, null);
    assert.equal(missing.errors[0]!.producer, "staging.report");
  });

  test.each([4, 8])("STG-1 incremental reportStaging preserves exact correction parity across edits of %i bodies", (bodyCount): void => {
    const makeStaging = (angle0: number): IAutoMovieStaging => {
      const base = createBarrierStaging({ angle: 20, end: 2 });
      const hingeBody = base.bodies[1]!;
      assert.ok(hingeBody.rig.type === "rig");
      const rigTemplate = hingeBody.rig;
      const bodies = Array.from({ length: bodyCount }, (_, i) => ({
        ...hingeBody,
        id: `arm${i}`,
        rig: { ...rigTemplate, id: `arm-rig-${i}` },
      }));
      const statements: IAutoMovieStagingStatement[] = [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "mid", at: { type: "second", second: 1 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
        ...bodies.flatMap(({ id }, i): IAutoMovieStagingStatement[] => [
          {
            type: "base",
            id: `base-${id}`,
            body: id,
            during: { type: "interval", from: atMoment("start"), to: atMoment("end") },
            pace: { type: "keyed" },
            keys: [
              { at: atMoment("start"), values: [{ of: "hinge", axis: "lift", value: 0, rate: 0 }] },
              { at: atMoment("end"), values: [{ of: "hinge", axis: "lift", value: 0, rate: 0 }] },
            ],
          },
          {
            type: "goal",
            id: `goal-${id}`,
            when: { type: "moment", at: atMoment("mid") },
            aim: {
              type: "measure",
              measure: { type: "coordinate", coordinate: { body: id, of: "hinge", axis: "lift" } },
              within: { least: i === 0 ? angle0 : 15 + i, most: i === 0 ? angle0 : 15 + i },
            },
          },
        ]),
      ];
      return {
        ...base,
        id: "multi-arm",
        bodies,
        end: atMoment("end"),
        report: ["corrections"],
        statements,
      };
    };

    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });

    // Cold, edit body 0 only, then undo back to original.
    for (const [step, angle0] of [10, 25, 10].entries()) {
      const decl = makeStaging(angle0);
      assert.ok(compiler.replace([decl]).success);
      const live = compiler.staging.report({ staging: decl.id });
      assert.ok(live.success, JSON.stringify(live.success ? [] : live.errors));
      assert.equal(live.value.corrections?.length, bodyCount);

      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace([decl]).success);
      const baseline = fresh.staging.report({ staging: decl.id });
      assert.deepEqual(live, baseline);

      // Verify body 0 tracks the edited target while untouched bodies 1..N-1 keep exact excursions.
      const arm0 = live.value.corrections!.find(({ body }) => body === "arm0");
      assert.ok(arm0?.most !== null && arm0?.most !== undefined);
      assert.ok(Math.abs(arm0.most.value - angle0) <= 0.2);
      if (step === 0) {
        const warmBefore = runs.length;
        assert.deepEqual(compiler.staging.report({ staging: decl.id }), live);
        assert.equal(runs.length, warmBefore);
      }
    }

    // Direct pass proof: second report on the same record identity reuses untouched body cells via `before.corrections`.
    const db = createDatabase({});
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const captured: ReadonlyMap<string, readonly unknown[]>[] = [];
      for (const angle0 of [10, 25]) {
        const played = read(db, (context) => {
          const passes = register(context);
          const built = AutoMovieKinematicsStagingPlaying.play({
            passes,
            staging: makeStaging(angle0),
            continues: null,
            rig: () => assert.fail("Every rig is stated in place."),
          });
          assert.ok(built.success);
          const wrapped = {
            ...passes,
            reportStaging: (
              unit: string,
              props: Parameters<typeof passes.reportStaging>[1],
            ) => passes.reportStaging(unit, {
              ...props,
              onCorrections: (facts) => {
                captured.push(facts.cells);
                props.onCorrections?.(facts);
              },
            }),
          };
          const reported = AutoMovieKinematicsStagingPlaying.report(wrapped, built.value);
          assert.equal(reported.report.corrections?.length, bodyCount);
          return reported;
        });
        assert.ok(played.report.corrections !== undefined);
      }
      assert.equal(captured.length, 2);
      const [firstCells, secondCells] = captured;
      assert.ok(firstCells !== undefined && secondCells !== undefined);
      let reused = 0;
      for (const [key, list] of secondCells) {
        if (firstCells.get(key) === list) ++reused;
      }
      assert.ok(
        reused >= bodyCount - 1,
        `Expected at least ${bodyCount - 1} untouched body cells reused by identity, got ${reused} of ${secondCells.size}`,
      );
    } finally {
      db.close();
    }
  });
});

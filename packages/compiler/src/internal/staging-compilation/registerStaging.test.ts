import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieRig,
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
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnHeight } from "../test/trial/goalOnHeight";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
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
  test("equivalent quiet outputs share the compilation across reordered reads, edits and undo", (): void => {
    const staging = createRidingBarrier();
    const service = open();
    let compilations = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" && name === "stagingCompilation.compilation") ++compilations;
      },
    });
    assert.ok(compiler.replace([staging]).success);
    const work: number[][] = [];
    try {
      const outputs: { body: string }[] = [];
      for (const count of [8, 16, 0, 8]) {
        outputs.length = 0;
        for (let i = 0; i < count; ++i)
          outputs.push({ body: (i + Number(count === 16)) % 2 ? "barrier" : "cart" });
        const demand = { report: false, outputs };
        using fresh = new AutoMovieCompiler({ capacity: 0 });
        const quiet = compiler.staging.compile({ staging: staging.id, demand });
        assert.ok(quiet.success);
        assert.deepEqual(quiet, fresh.staging.compile({ staging, demand }));
        const bare = service.ask((context, all) => all.compile(context, { staging, demand }));
        assert.ok(bare.success);
        assert.equal(bare.value.motion.digest, quiet.value.motion.digest);
        assert.ok(bare.value.report.statements.every(({ answers }) =>
          answers.every(({ outcome }) => outcome.type === "untested")));
        work.push([compilations, service.count("compilation")]);
      }
      const checked = compiler.staging.compile({ staging: staging.id, demand: { outputs } });
      assert.ok(checked.success);
      assert.ok(checked.value.report.statements.some(({ answers }) =>
        answers.some(({ outcome }) => outcome.type === "met")));
      assert.deepEqual(work, [[1, 1], [1, 1], [2, 2], [2, 2]]);
      assert.equal(compilations, 3);
    } finally {
      service.close();
    }
  });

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
      // Pure animator: without an authored root trajectory, the ball stays at its 1 m start height,
      // and the horizon-cut prefix agrees bit-for-bit with the full motion.
      assert.ok(Math.abs(ball.frames[1]! - 1) <= 0.001, `${ball.frames[1]} m`);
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

  test("STG-2 staging.report skips full compilation wrapping while sharing played and report records", (): void => {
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

    // Asking for the standalone report reuses warm `played` and never wraps/freezes `motion` in `compilation`.
    const standalone = compiler.staging.report({ staging: base.id });
    assert.ok(standalone.success);
    assert.equal(count("stagingCompilation.played"), 1);
    assert.equal(count("stagingCompilation.report"), 1);
    assert.equal(count("stagingCompilation.compilation"), 0);
    assert.equal(count("stagingCompilation.located"), 0);

    // Warm repeat of report executes zero queries.
    const beforeWarm = runs.length;
    assert.deepEqual(compiler.staging.report({ staging: base.id }), standalone);
    assert.equal(runs.length, beforeWarm);

    // Subsequent compile reuses `played` and `stagingCompilation.report` (and `checkedReport`) and agrees bit-for-bit.
    const full = compiler.staging.compile({ staging: base.id });
    assert.ok(full.success);
    assert.equal(count("stagingCompilation.played"), 1);
    assert.equal(count("stagingCompilation.report"), 1);
    assert.equal(count("stagingCompilation.compilation"), 1);
    assert.equal(count("stagingCompilation.located"), 1);
    assert.deepEqual(full.value.report, standalone.value);

    // Direct service wrapping/copy control: standalone `open().report` skips `stagingCompilation.compilation`
    // even when cold and shares one `stagingCompilation.report` execution with subsequent `compile`.
    const direct = open();
    try {
      const directReport = direct.ask((context, all) => all.report(context, { staging: base }));
      assert.ok(directReport.success);
      assert.equal(direct.count("played"), 1);
      assert.equal(direct.count("report"), 1);
      assert.equal(direct.count("compilation"), 0);
      const directCompile = direct.ask((context, all) => all.compile(context, { staging: base }));
      assert.ok(directCompile.success);
      assert.equal(direct.count("played"), 1);
      assert.equal(direct.count("report"), 1);
      assert.equal(direct.count("compilation"), 1);
      assert.deepEqual(directCompile.value.report, directReport.value);
    } finally {
      direct.close();
    }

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
      assert.deepEqual(live.value.corrections!.map(({ body }) => body),
        Array.from({ length: bodyCount }, (_, i) => "arm" + i));
      for (let i = 1; i < bodyCount; ++i) {
        const peak = live.value.corrections![i]!.most;
        assert.ok(peak && Math.abs(peak.value - (15 + i)) <= 0.2, JSON.stringify({ step, i, peak }));
      }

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

  test("#8706 contact-sampling report dependencies seed tracing under empty outputs while presentation edits reuse playback", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const padRig = (
      id: string,
      siteId: string,
      mass: number | null,
      siteY: number,
      siteRot: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
    ) =>
      createBlockRig({
        id,
        half: { x: 0.2, y: 0.1, z: 0.2 },
        mass,
        sites: [
          {
            id: siteId,
            frame: { position: { x: 0, y: siteY, z: 0 }, rotation: siteRot },
            patch: { x: 0.2, z: 0.2 },
          },
        ],
      });
    const baseStaging: IAutoMovieStaging = {
      type: "staging",
      id: "contact-seed",
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: atMoment("t1"),
      bodies: [
        {
          id: "deck",
          rig: padRig("deck-rig", "top", null, 0.1, still),
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
        },
        {
          id: "slider",
          rig: padRig("slider-rig", "bottom", 1, -0.1, { x: 1, y: 0, z: 0, w: 0 }),
          fixed: true,
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0.2, z: 0 }, rotation: still } },
        },
      ],
      statements: [
        { type: "instant", id: "t0", at: { type: "second", second: 0 } },
        { type: "instant", id: "t1", at: { type: "second", second: 1 } },
        {
          type: "path",
          id: "slide-path",
          during: { type: "interval", from: atMoment("t0"), to: atMoment("t1") },
          pace: { type: "keyed" },
          course: {
            type: "points",
            in: { type: "world" },
            frame: { type: "body", body: "slider" },
            attitude: { type: "free" },
            points: [
              { at: atMoment("t0"), place: { x: 0, y: 0.2, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
              { at: atMoment("t1"), place: { x: 1, y: 0.2, z: 0 }, velocity: { x: 1, y: 0, z: 0 } },
            ],
          },
        },
        {
          type: "relation",
          id: "slide-contact",
          meet: "surfaces",
          during: { type: "interval", from: atMoment("t0"), to: atMoment("t1") },
          a: { type: "body", body: "deck", frame: "top" },
          b: { type: "body", body: "slider", frame: "bottom" },
          hold: { x: { type: "open" }, z: { type: "open" }, turnY: { type: "open" } },
        },
      ],
    };
    // Find the report statement index of `slide-contact` from a full baseline.
    using probe = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(probe.replace([baseStaging]).success);
    const probeReport = probe.staging.report({ staging: baseStaging.id });
    assert.ok(probeReport.success);
    const relIdx: number = probeReport.value.statements.findIndex(
      (s) => s.statement.path.at(-1) === "slide-contact",
    );
    assert.ok(relIdx >= 0);

    const contactSampling = {
      type: "contact-sampling" as const,
      statement: relIdx,
      seconds: [0, 0.25, 0.5, 0.75, 1],
      maxDistance: 0.5,
    };
    const withContact: IAutoMovieStaging = { ...baseStaging, report: [contactSampling] };
    const withContactAndCorrections: IAutoMovieStaging = {
      ...baseStaging,
      report: ["corrections", contactSampling],
    };
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    const count = (name: string): number => runs.filter((n) => n === name).length;
    assert.ok(compiler.replace([withContact]).success);

    // Full baseline with all outputs solved must detect the 1.0 m slip (> 0.5 m maxDistance) with a warning.
    using full = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(full.replace([withContact]).success);
    const fullCompiled = full.staging.compile({ staging: withContact.id });
    const fullReported = full.staging.report({ staging: withContact.id });
    assert.ok(fullCompiled.success && fullReported.success);
    assert.ok((fullReported.warnings?.length ?? 0) > 0, "expected slip warning on 1 m slide");

    // Under empty `outputs: []`, contact-sampling seeds `slide-contact`'s bodies before tracing so
    // sampled contact rows and slip warnings match full playback identically.
    const emptyDemand = { outputs: [] as const };
    const selectiveReport = compiler.staging.report({ staging: withContact.id, demand: emptyDemand });
    const selectiveCompile = compiler.staging.compile({ staging: withContact.id, demand: emptyDemand });
    assert.ok(selectiveReport.success && selectiveCompile.success);
    assert.deepEqual(selectiveReport.value.samples, fullReported.value.samples);
    assert.deepEqual(selectiveCompile.value.report.samples, fullCompiled.value.report.samples);
    assert.deepEqual(selectiveReport.warnings ?? [], fullReported.warnings ?? []);
    assert.equal(count("stagingCompilation.played"), 1);

    // Presentation-only report edit (prepending `"corrections"`) keeps identical contact seeds,
    // shifts the authored request index 0 -> 1, and reuses `played`.
    assert.ok(compiler.replace([withContactAndCorrections]).success);
    const afterPresEdit = compiler.staging.report({ staging: withContact.id, demand: emptyDemand });
    assert.ok(afterPresEdit.success);
    assert.deepEqual(
      afterPresEdit.value.samples,
      fullReported.value.samples?.map((row) => ({ ...row, request: 1 })),
    );
    assert.equal(count("stagingCompilation.played"), 1);

    // Sample times, warning thresholds and repeated measurements affect the
    // report, while the relation whose bodies need solving stays the same.
    const changed = { ...contactSampling, seconds: [0, 0.5, 1], maxDistance: 2 };
    const plays: number[] = [];
    for (const report of [[changed], [changed, contactSampling], [contactSampling]]) {
      const next = { ...baseStaging, report };
      assert.ok(compiler.replace([next]).success);
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace([next]).success);
      const request = { staging: next.id, demand: emptyDemand };
      const compiled = compiler.staging.compile(request);
      assert.deepEqual(compiled, fresh.staging.compile(request));
      assert.ok(compiled.success);
      assert.deepEqual(compiled.value.report.asked, report);
      assert.equal(compiled.warnings?.some((one) => one.kind === "missed") ?? false, report.includes(contactSampling));
      plays.push(count("stagingCompilation.played"));
    }
    assert.deepEqual(plays, [1, 1, 1]);
    assert.ok(compiler.replace([{ ...baseStaging, report: [] }]).success);
    assert.ok(compiler.staging.report({ staging: baseStaging.id, demand: emptyDemand }).success);
    assert.equal(count("stagingCompilation.played"), 2);
  });

  test("AST-UT-04 · Decide a choice on the incoming side without executing both groups (#8560)", (): void => {
    const selectorRig: IAutoMovieRig = {
      type: "rig",
      id: "selector",
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "dial", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "knob",
          parent: "base",
          child: "dial",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [
              { id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -90, most: 90 }, rest: 0 },
            ],
          },
        },
      ],
    };
    const armRig: IAutoMovieRig = {
      type: "rig",
      id: "arm-only-lift",
      links: [
        { id: "post", mass: null, solids: [] },
        { id: "arm", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "hinge",
          parent: "post",
          child: "arm",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [
              { id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -80, most: 80 }, rest: 0 },
            ],
          },
        },
      ],
      sites: [
        {
          id: "tip",
          on: { type: "link", id: "arm", frame: { position: { x: 0, y: 0, z: 0.5 }, rotation: TRIAL_ORIGIN.rotation } },
          surface: { type: "point" },
        },
      ],
    };

    const makeChoiceStaging = (most: number, badUnselected: boolean = false): IAutoMovieStaging => ({
      ...TRIAL_SETTING,
      tolerance: { ...TRIAL_SETTING.tolerance, angle: 0.1 },
      id: "ast-ut-04-choice",
      end: atMoment("t3"),
      bodies: [
        placeBody("selector", selectorRig, {}, true),
        placeBody("arm", armRig, { place: { position: { x: 2, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
      ],
      statements: [
        momentAt("t0", 0),
        momentAt("t1", 1),
        momentAt("t2", 2),
        momentAt("t3", 3),
        baseOf("selector-step", "selector", spanOf(atMoment("t0"), atMoment("t3")), [
          { at: atMoment("t0"), values: [{ of: "knob", axis: "turn", value: 0, rate: 0 }] },
          { at: atMoment("t1"), values: [{ of: "knob", axis: "turn", value: 8, rate: 0, incoming: { value: 0, rate: 0 } }] },
          { at: atMoment("t3"), values: [{ of: "knob", axis: "turn", value: 8, rate: 0 }] },
        ]),
        {
          type: "choice",
          id: "decide",
          at: atMoment("t1"),
          groups: [
            {
              id: "raise",
              when: {
                type: "within",
                measure: { type: "coordinate", coordinate: { body: "selector", of: "knob", axis: "turn" } },
                within: { most },
              },
              statements: [
                goalOnHeight("lift-tip", atMoment("t2"), onBody("arm", "tip"), 0.25),
              ],
            },
            {
              id: "stay",
              statements: badUnselected
                ? [goalOnHeight("ghost-goal", atMoment("t2"), onBody("missing-body", "tip"), 0.25)]
                : [],
            },
          ],
        },
      ],
    });

    const runCold = (most: number, observeOn: boolean, badUnselected: boolean = false) => {
      const executed: string[] = [];
      using compiler = new AutoMovieCompiler(
        observeOn
          ? {
              observe({ type, name }) {
                if (type === "execute" || type === "service") executed.push(name);
              },
            }
          : undefined,
      );
      const decl = makeChoiceStaging(most, badUnselected);
      assert.ok(compiler.replace([decl]).success);
      const moved = compiler.staging.motion({ staging: decl.id });
      if (!badUnselected) {
        assert.ok(moved.success, JSON.stringify(moved.success ? null : moved.errors));
        assert.deepEqual(moved.warnings ?? [], []);
      }
      assert.ok(moved.value !== null);
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: moved.value });
      assert.ok(prepared.success);
      // Late-first, both sides at cut, and backward reads.
      const readVal = (second: number, side: "left" | "right", bodyIdx: number): number => {
        const b = prepared.value.read({ second, side, rates: false }).bodies[bodyIdx]!;
        assert.equal(b.type, "present");
        return b.values[0]!;
      };
      const armAt2 = readVal(2, "left", 1);
      const selAt1Right = readVal(1, "right", 0);
      const selAt1Left = readVal(1, "left", 0);
      const selAt05 = readVal(0.5, "left", 0);
      const armAt05 = readVal(0.5, "left", 1);
      return {
        moved,
        armTipYAt2: -0.5 * Math.sin((armAt2 * Math.PI) / 180),
        selAt1Left,
        selAt1Right,
        selAt05,
        armAt05,
        poseExecs: executed.filter((n) => n === "stagingCompilation.pose").length,
      };
    };

    const takenRaise = runCold(1, true);
    const takenStay = runCold(-1, true);
    const takenRaisePlain = runCold(1, false);
    const takenStayPlain = runCold(-1, false);

    assert.deepEqual(takenRaise.moved.value, takenRaisePlain.moved.value);
    assert.deepEqual(takenStay.moved.value, takenStayPlain.moved.value);

    // Identical prefix before 1 s; incoming left = 0, outgoing right = 8 at 1 s.
    near(takenRaise.selAt05, 0, 1e-6, "raise selector at 0.5 s");
    near(takenStay.selAt05, 0, 1e-6, "stay selector at 0.5 s");
    near(takenRaise.armAt05, 0, 1e-6, "raise arm at 0.5 s");
    near(takenStay.armAt05, 0, 1e-6, "stay arm at 0.5 s");
    near(takenRaise.selAt1Left, 0, 1e-6, "selector left at 1 s");
    near(takenRaise.selAt1Right, 8, 1e-6, "selector right at 1 s");
    near(takenStay.selAt1Left, 0, 1e-6, "stay selector left at 1 s");
    near(takenStay.selAt1Right, 8, 1e-6, "stay selector right at 1 s");

    // Incoming 0 <= +1 selects raise (tip Y = 0.25 m); 0 <= -1 is false -> selects stay (tip Y = 0 m).
    near(takenRaise.armTipYAt2, 0.25, TRIAL_SETTING.tolerance.distance, "raise tip Y at 2 s");
    near(takenStay.armTipYAt2, 0, TRIAL_SETTING.tolerance.distance, "stay tip Y at 2 s");

    // Minimum numerical work: unselected raise group runs zero pose solves; selected raise runs >= 1.
    assert.equal(takenStay.poseExecs, 0);
    assert.ok(takenRaise.poseExecs >= 1, `expected pose solves for raise, got ${takenRaise.poseExecs}`);

    // Structural control: unresolved body reference in unselected `stay` group is reported once with surviving valid motion.
    const badCtrl = runCold(1, true, true);
    assert.equal(badCtrl.moved.success, false);
    const refErrors = badCtrl.moved.errors.filter((e) => e.kind === "reference");
    assert.equal(refErrors.length, 1, JSON.stringify(badCtrl.moved.errors));
    near(badCtrl.armTipYAt2, 0.25, TRIAL_SETTING.tolerance.distance, "surviving valid raise motion");
  });

  test("AST-UT-05 · Attribute demand to a mandatory goal outside the requested bodies (#8561)", (): void => {
    const [SLEDGE, BARRIER, CART] = [0, 1, 2];
    const readFull = (demand: boolean) => {
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      const decl = createRidingBarrier({ demand });
      assert.ok(fresh.replace([decl]).success);
      const res = fresh.staging.motion({ staging: decl.id });
      assert.ok(res.success);
      return res.value;
    };
    const runSelective = (demand: boolean, observeOn: boolean) => {
      const executed: string[] = [];
      using compiler = new AutoMovieCompiler(
        observeOn
          ? {
              observe({ type, name }) {
                if (type === "execute" || type === "service") executed.push(name);
              },
            }
          : undefined,
      );
      const decl = createRidingBarrier({ demand });
      assert.ok(compiler.replace([decl]).success);
      const res = compiler.staging.motion({
        staging: decl.id,
        demand: { outputs: [{ body: "barrier" }] },
      });
      assert.ok(res.success, JSON.stringify(res.success ? null : res.errors));
      return {
        motion: res.value,
        poseExecs: executed.filter((n) => n === "stagingCompilation.pose").length,
      };
    };

    const fullOptional = readFull(false);
    const fullRequired = readFull(true);
    const opt = runSelective(false, true);
    const req = runSelective(true, true);
    const optPlain = runSelective(false, false);
    const reqPlain = runSelective(true, false);

    assert.deepEqual(opt.motion, optPlain.motion);
    assert.deepEqual(req.motion, reqPlain.motion);

    // Barrier (30 deg at 1 s) and sledge (2 m X at 2 s) match unrestricted fresh reads in both.
    for (const [sel, full] of [[opt.motion, fullOptional], [req.motion, fullRequired]] as const) {
      near(firstValue(sel, 1, BARRIER), 30, 0.1, "barrier lift at 1 s");
      assert.deepEqual(play(sel, 1)[BARRIER], play(full, 1)[BARRIER]);
      const sledge2 = play(sel, 2)[SLEDGE]!;
      assert.equal(sledge2.type, "present");
      near(sledge2.frames[0]!, 2, 0.002, "sledge X at 2 s");
    }

    // Cart is explicitly unread (by body id, coordinate, and interval) when optional, and steered to 20 deg when required.
    const cartUnreadOpt = (opt.motion.unread ?? []).filter((u) => u.body === CART);
    assert.ok(cartUnreadOpt.length > 0, `expected cart unread entry when optional: ${JSON.stringify(opt.motion.unread)}`);
    assert.ok(cartUnreadOpt.some((u) => u.coordinates.includes(0) && u.interval.start <= 1 && u.interval.end >= 1));
    near(firstValue(req.motion, 1, CART), 20, 0.1, "required cart steer at 1 s");
    const cartUnreadReq = (req.motion.unread ?? []).filter(
      (u) => u.body === CART && u.coordinates.includes(0) && u.interval.start <= 1 && u.interval.end >= 1,
    );
    assert.equal(cartUnreadReq.length, 0);

    // Optional cart executes strictly fewer pose solves than required cart.
    assert.ok(opt.poseExecs > 0 && opt.poseExecs < req.poseExecs, `${opt.poseExecs} vs ${req.poseExecs}`);

    // Update cycle: false -> true -> false matches cold sessions with no stale unread mask or unnecessary rebuilds on revert.
    const liveExecs: string[] = [];
    using live = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") liveExecs.push(name);
      },
    });
    assert.ok(live.replace([createRidingBarrier({ demand: false })]).success);
    const m0 = live.staging.motion({ staging: "riding", demand: { outputs: [{ body: "barrier" }] } });
    assert.ok(m0.success);
    assert.deepEqual(m0.value, opt.motion);

    assert.ok(live.update(createRidingBarrier({ demand: true })).success);
    const m1 = live.staging.motion({ staging: "riding", demand: { outputs: [{ body: "barrier" }] } });
    assert.ok(m1.success);
    assert.deepEqual(m1.value, req.motion);

    liveExecs.length = 0;
    assert.ok(live.update(createRidingBarrier({ demand: false })).success);
    const m2 = live.staging.motion({ staging: "riding", demand: { outputs: [{ body: "barrier" }] } });
    assert.ok(m2.success);
    assert.deepEqual(m2.value, opt.motion);
    assert.equal(liveExecs.filter((n) => n === "stagingCompilation.pose").length, 0);
  });

  test("resolves environment water declarations into fluid influences with buoyancy, waves, flow, and time-varying level (#8829)", (): void => {
    const floatRig = createBlockRig({
      id: "float-box",
      half: { x: 0.25, y: 0.25, z: 0.25 },
      // Volume = 0.125 m^3, mass = 62.5 kg -> density = 500 kg/m^3 (buoyant in 1000 kg/m^3 water).
      mass: 62.5,
      sites: [],
    });
    const makeHarbor = (
      waterHeight: number,
      steepness: number = 0.1,
      unbounded: boolean = false,
      level: number = 0,
    ): IAutoMovieEnvironmentDeclaration => ({
      type: "environment",
      id: "harbor",
      entries: [
        {
          type: "place",
          id: "basin",
          // Keep the buoy inside the pond at two whole wavelengths from the origin.
          place: { offset: { x: -8, y: 0, z: -8 } },
          content: {
            type: "terrain",
            width: 20,
            depth: 20,
            tolerance: 0.1,
            relief: { type: "plane", height: -2 },
            finish: { color: "#887766", roughness: 0.9 },
            water: [
              {
                id: "pond",
                unbounded,
                outline: { type: "rectangle", x: 2, z: 2, width: 16, depth: 16 },
                height: waterHeight,
                depth: 3,
                grade: { cut: 0.5, fill: 0.5 },
                finish: { color: "#225588", roughness: 0.1 },
                flow: { x: 0.4, y: 0, z: 0 },
                waves: {
                  type: "gerstner",
                  level,
                  waves: [
                    {
                      amplitude: 0.04,
                      length: 4,
                      direction: { x: 1, y: 0, z: 0 },
                      steepness,
                      phase: 0,
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    });
    const makeBuoyStaging = (
      envId: string | undefined,
      waterPath: readonly [string, ...string[]],
      levelRise: number = 0,
    ): IAutoMovieStaging => ({
      ...TRIAL_SETTING,
      id: "buoy-test",
      end: atMoment("t1"),
      bodies: [
        placeBody("buoy", floatRig, {
          place: { position: { x: 0, y: 1.0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        }),
      ],
      statements: [
        momentAt("t0", 0),
        momentAt("t1", 1),
        {
          type: "influence",
          id: "pond-fluid",
          when: spanOf(atMoment("t0"), atMoment("t1")),
          law: {
            type: "fluid",
            on: { bodies: ["buoy"] },
            surface: { type: "world" },
            bounded: true,
            density: 1000,
            viscosity: 0.001,
            flow: { x: 0, y: 0, z: 0 },
            water: {
              ...(envId !== undefined ? { environment: envId } : {}),
              path: waterPath,
              ...(levelRise !== 0
                ? {
                    level: {
                      keys: [
                        { at: atMoment("t0"), value: 0 },
                        { at: atMoment("t1"), value: levelRise },
                      ],
                    },
                  }
                : {}),
            },
          },
        },
      ],
    });

    using compiler = new AutoMovieCompiler();
    assert.ok(compiler.replace([makeHarbor(1.5), makeBuoyStaging("harbor", ["basin", "pond"])]).success);
    const lowWater = compiler.staging.motion({ staging: "buoy-test" });
    assert.ok(lowWater.success, JSON.stringify(lowWater.success ? null : lowWater.errors));
    const lowBuoy = play(lowWater.value, 1)[0]!;
    assert.equal(lowBuoy.type, "present");
    // Water height 1.5 m lifts the 500 kg/m^3 box starting at y = 1.0 m upward and water flow drifts it along +X.
    assert.ok(lowBuoy.frames[1]! > 1.2, `expected buoyancy lift from y=1.0 toward 1.5, got ${lowBuoy.frames[1]}`);
    assert.ok(lowBuoy.frames[0]! > 0.01, `expected +X flow drift, got ${lowBuoy.frames[0]}`);

    // Updating the environment water height to 2.5 m invalidates and lifts the buoy higher.
    assert.ok(compiler.update(makeHarbor(2.5)).success);
    const highWater = compiler.staging.motion({ staging: "buoy-test" });
    assert.ok(highWater.success);
    const highBuoy = play(highWater.value, 1)[0]!;
    assert.equal(highBuoy.type, "present");
    assert.ok(
      highBuoy.frames[1]! > lowBuoy.frames[1]! + 0.1,
      `expected higher water to lift buoy higher: ${highBuoy.frames[1]} vs ${lowBuoy.frames[1]}`,
    );

    // Extending the horizontal footprint cannot turn the air above a sea into water.
    const compareSurface = (height: number, unbounded: boolean) => {
      assert.ok(compiler.update(makeHarbor(height, 0.1, unbounded)).success);
      const current = compiler.staging.motion({ staging: "buoy-test" });
      assert.ok(current.success);
      const sample = play(current.value, 0.1)[0]!;
      assert.ok(sample.type === "present");
      return sample.frames[1]!;
    };
    const dry = compareSurface(-2, false);
    assert.ok(dry < 1);
    assert.equal(compareSurface(-2, true), dry);
    const wet = compareSurface(2.5, true);
    assert.ok(wet > 1);
    assert.equal(compareSurface(2.5, false), wet);
    assert.equal(compareSurface(-2, true), dry);

    // One active terrain, stated twice under different choices, carries the current.
    const turned = makeHarbor(1.5);
    const basin = turned.entries[0]!;
    assert.ok(basin.type === "place");
    const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const pool: IAutoMovieEnvironmentDeclaration = {
      ...turned, axes: { pick: ["dry", "wet"] }, choices: { pick: "wet" },
      entries: [
        { ...basin, when: { axis: "pick", option: "dry" }, place: { offset: { x: -8, y: -5, z: -8 } } },
        { ...basin, when: { axis: "pick", option: "wet" }, place: { turn: quarter, offset: { x: -8, y: 0, z: 8 } } },
      ],
    };
    const rotatedTrial: IAutoMovieStaging = {
      ...makeBuoyStaging("harbor", ["basin", "pond"]),
      bodies: [placeBody("buoy", floatRig, {
        place: { position: { x: 0, y: 1, z: 0 }, rotation: quarter },
      })],
    };
    assert.ok(compiler.replace([pool, rotatedTrial]).success);
    const drift = compiler.staging.motion({ staging: "buoy-test" });
    assert.ok(drift.success, JSON.stringify(drift.success ? [] : drift.errors));
    const turnedBuoy = play(drift.value, 1)[0]!;
    assert.equal(turnedBuoy.type, "present");
    assert.ok(turnedBuoy.frames[2]! < -0.01, JSON.stringify(turnedBuoy.frames));
    // Compare integration in the same world frame. A turned box and the original box
    // have different world-axis force fits, even when their local motion agrees.
    const manual = compiler.staging.motion({ staging: {
      ...rotatedTrial, id: "explicit-fluid",
      statements: [
        momentAt("t0", 0), momentAt("t1", 1),
        {
          type: "influence", id: "pond-fluid", when: spanOf(atMoment("t0"), atMoment("t1")),
          law: {
            type: "fluid", on: { bodies: ["buoy"] }, density: 1000, viscosity: 0.001,
            bounded: true, flow: { x: 0.4, y: 0, z: 0 },
            surface: {
              type: "offset", from: { type: "world" },
              by: { position: { x: -8, y: 1.5, z: 8 }, rotation: quarter },
            },
            waves: {
              type: "gerstner", level: 0,
              waves: [{
                amplitude: 0.04, length: 4, direction: { x: 1, y: 0, z: 0 },
                steepness: 0.1, phase: 0,
              }],
            },
          },
        },
      ],
    } });
    assert.ok(manual.success, JSON.stringify(manual.success ? [] : manual.errors));
    const manualBuoy = play(manual.value, 1)[0]!;
    assert.equal(manualBuoy.type, "present");
    assert.deepEqual(turnedBuoy.frames, manualBuoy.frames);
    const driftHeightError = Math.abs(turnedBuoy.frames[1]! - lowBuoy.frames[1]!);
    const expectedDriftError = Math.abs(manualBuoy.frames[1]! - lowBuoy.frames[1]!);

    const repeated: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "harbor", entries: [],
      space: {
        type: "space", id: "bays", places: [],
        children: [{
          name: "piers", space: { type: "space", id: "bay", places: [], layout: pool },
          repeat: {
            keys: ["one/two", "other"],
            relation: { type: "grid", columns: 2, stepX: 40, stepZ: 40 },
          },
        }],
      },
    };
    assert.ok(compiler.replace([repeated, {
      ...rotatedTrial, statements: makeBuoyStaging("harbor", ["piers", "one/two", "basin", "water", "pond"]).statements,
    }]).success);
    const member = compiler.staging.motion({ staging: "buoy-test" });
    assert.ok(member.success, JSON.stringify(member.success ? [] : member.errors));
    const moved = play(member.value, 1)[0]!;
    assert.equal(moved.type, "present");
    assert.ok(moved.frames[2]! < -0.01, JSON.stringify(moved.frames));
    assert.ok(compiler.update(makeBuoyStaging("harbor", ["pond"])).success);
    const ambiguous = compiler.staging.motion({ staging: "buoy-test" });
    assert.ok(!ambiguous.success && ambiguous.errors.some((error) => error.kind === "ambiguous"),
      JSON.stringify(ambiguous.success ? [] : ambiguous.errors));
    assert.ok(compiler.replace([turned, makeBuoyStaging("harbor", ["basin", "pond"])]).success);
    const restored = compiler.staging.motion({ staging: "buoy-test" });
    assert.ok(restored.success);
    assert.deepEqual(play(restored.value, 1), play(lowWater.value, 1));

    assert.ok(compiler.update(makeHarbor(1, 0.1, false, 0.5)).success);
    const raised = compiler.staging.motion({ staging: "buoy-test" });
    assert.ok(raised.success);
    const raisedBuoy = play(raised.value, 1)[0]!;
    assert.equal(raisedBuoy.type, "present");
    assert.ok(Math.abs(raisedBuoy.frames[1]! - lowBuoy.frames[1]!) < 1e-5,
      JSON.stringify({ original: lowBuoy.frames, raised: raisedBuoy.frames }));

    // Negative controls: missing environment, missing water path, and non-invertible wave steepness.
    assert.ok(compiler.update(makeBuoyStaging("no-such-env", ["basin", "pond"])).success);
    const missingEnv = compiler.staging.motion({ staging: "buoy-test" });
    assert.equal(missingEnv.success, false);
    assert.equal(missingEnv.errors[0]?.kind, "reference");
    assert.deepEqual(missingEnv.errors[0]?.segments, ["statements", 2, "law", "water", "environment"]);

    assert.ok(compiler.update(makeBuoyStaging("harbor", ["basin", "missing-pond"])).success);
    const missingPath = compiler.staging.motion({ staging: "buoy-test" });
    assert.equal(missingPath.success, false);
    assert.equal(missingPath.errors[0]?.kind, "reference");
    assert.deepEqual(missingPath.errors[0]?.segments, ["statements", 2, "law", "water", "path"]);

    assert.ok(compiler.replace([makeHarbor(1.5, 1.5), makeBuoyStaging("harbor", ["basin", "pond"])]).success);
    const badWave = compiler.staging.motion({ staging: "buoy-test" });
    assert.equal(badWave.success, false);
    assert.ok(
      badWave.errors.some(
        (e) =>
          e.kind === "range" &&
          e.segments.length === 4 &&
          e.segments[0] === "statements" &&
          e.segments[1] === 2 &&
          e.segments[2] === "law" &&
          e.segments[3] === "water",
      ),
      JSON.stringify(badWave.errors),
    );
    assert.ok(driftHeightError <= TRIAL_SETTING.tolerance.distance);
    assert.ok(Math.abs(driftHeightError - expectedDriftError) < 1e-5,
      JSON.stringify({ original: lowBuoy.frames, turned: turnedBuoy.frames, explicit: manualBuoy.frames }));
  });

  test("avoids redundant opaque walks on played inputs, plain reports and surface lines while isolating translated actors", (): void => {
    const postBlock = createBlockRig({ id: "post-block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
    const armBlock = createBlockRig({ id: "arm-block", half: { x: 0.05, y: 0.05, z: 0.25 }, mass: null, sites: [] });
    const actorRig = (id: string): IAutoMovieRig => ({
      type: "rig",
      id,
      materials: postBlock.materials,
      links: [
        { id: "post", mass: null, solids: postBlock.links[0]!.solids },
        { id: "arm", mass: null, solids: armBlock.links[0]!.solids },
      ],
      joints: [
        {
          id: "hinge",
          parent: "post",
          child: "arm",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [{ id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -80, most: 80 }, rest: 0 }],
          },
        },
      ],
      sites: [
        {
          id: "tip",
          on: { type: "link", id: "arm", frame: { position: { x: 0, y: 0, z: 0.5 }, rotation: TRIAL_ORIGIN.rotation } },
          surface: { type: "point" },
        },
      ],
    });
    const makePairStaging = (targetY0: number, targetY1: number, required: boolean): IAutoMovieStaging => ({
      ...TRIAL_SETTING,
      id: "translated-pair",
      end: atMoment("end"),
      bodies: [
        {
          id: "actor-0",
          rig: { type: "reference", target: "rig", id: "shared-arm" },
          start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
          fixed: true,
        },
        {
          id: "actor-1",
          rig: { type: "reference", target: "rig", id: "shared-arm" },
          start: { in: { type: "world" }, place: { position: { x: 3, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
          fixed: true,
        },
      ],
      statements: [
        momentAt("start", 0),
        momentAt("reach", 1),
        momentAt("end", 2),
        {
          ...goalOnHeight("lift-0", atMoment("reach"), onBody("actor-0", "tip"), targetY0),
          ...(required ? { required: true as const } : {}),
        },
        {
          ...goalOnHeight("lift-1", atMoment("reach"), onBody("actor-1", "tip"), targetY1),
          ...(required ? { required: true as const } : {}),
        },
      ],
    });

    const events: { readonly type: string; readonly name: string }[] = [];
    const compiler = new AutoMovieCompiler({
      observe: (e) => { events.push({ type: e.type, name: e.name }); },
    });
    try {
      assert.ok(compiler.replace([actorRig("shared-arm"), makePairStaging(0.25, 0.25, true)]).success);
      // Demand-pruned compile with report: false skips reportStaging entirely.
      const noReport = compiler.staging.compile({
        staging: "translated-pair",
        demand: { report: false },
      });
      assert.ok(noReport.success);
      assert.equal(
        events.filter((e) => e.type === "execute" && e.name === "stagingCompilation.report").length,
        0,
      );

      events.length = 0;
      const first = compiler.staging.compile({ staging: "translated-pair" });
      assert.ok(first.success);
      // Canonical rig surface list prepares once across both translated actors.
      assert.ok(
        events.filter((e) => e.type === "execute" && e.name === "stagingCompilation.canonicalLineList").length <= 1,
      );

      // Both actors share the canonical rig yet solve independently at exact +3m X translation.
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: first.value.motion });
      assert.ok(prepared.success);
      const sample = prepared.value.read({ second: 1, side: "right", rates: false });
      const b0 = sample.bodies[0];
      const b1 = sample.bodies[1];
      assert.ok(b0?.type === "present" && b1?.type === "present");
      assert.ok(Math.abs((b1.frames[0]! - b0.frames[0]!) - 3) < 1e-6);
      assert.ok(Math.abs(b1.values[0]! - b0.values[0]!) < 1e-6);

      // Edit actor-1 only: actor-0 stays unchanged; impossible hard goals fail symmetrically on both actors.
      assert.ok(compiler.update(makePairStaging(5, 5, true)).success);
      const impossible = compiler.staging.compile({ staging: "translated-pair" });
      assert.equal(impossible.success, false);
      const failedIds = impossible.value!.report.statements
        .filter((s) =>
          s.answers.some((a) => AutoMovieKinematicsStagingPlaying.judge(a, Boolean(s.wish)) === "failed"),
        )
        .map((s) => s.statement.path.at(-1));
      assert.deepEqual(failedIds, ["lift-0", "lift-1"]);

      // Exact revert reuses cached playedContent & plain checkedReportContent with 0 pose/report execs.
      events.length = 0;
      assert.ok(compiler.update(makePairStaging(0.25, 0.25, true)).success);
      const reverted = compiler.staging.compile({ staging: "translated-pair" });
      assert.ok(reverted.success);
      assert.equal(
        events.filter((e) => e.type === "execute" && e.name === "stagingCompilation.pose").length,
        0,
      );
      assert.equal(
        events.filter((e) => e.type === "execute" && e.name === "stagingCompilation.report").length,
        0,
      );
      assert.deepEqual(reverted.value.report, first.value.report);
    } finally {
      compiler.close();
    }
  });

  test("shares one play across equivalent effective demands, preserves retained undo and isolates independent actors", (): void => {
    const postBlock = createBlockRig({ id: "w-post", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] });
    const armBlock = createBlockRig({ id: "w-arm", half: { x: 0.05, y: 0.05, z: 0.25 }, mass: null, sites: [] });
    const actorRig: IAutoMovieRig = {
      type: "rig",
      id: "walk-shared-rig",
      materials: postBlock.materials,
      links: [
        { id: "post", mass: null, solids: postBlock.links[0]!.solids },
        { id: "arm", mass: null, solids: armBlock.links[0]!.solids },
      ],
      joints: [
        {
          id: "hinge",
          parent: "post",
          child: "arm",
          frame: TRIAL_ORIGIN,
          motion: {
            type: "axes",
            axes: [{ id: "lift", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -80, most: 80 }, rest: 0 }],
          },
        },
      ],
      sites: [
        {
          id: "tip",
          on: { type: "link", id: "arm", frame: { position: { x: 0, y: 0, z: 0.5 }, rotation: TRIAL_ORIGIN.rotation } },
          surface: { type: "point" },
        },
      ],
    };

    const makeStaging = (opts: {
      readonly y0: number;
      readonly y1: number;
      readonly reversed?: boolean;
      readonly extraMoment?: boolean;
      readonly requireHidden?: boolean;
    }): IAutoMovieStaging => {
      const a0 = {
        id: "actor-0",
        rig: { type: "reference" as const, target: "rig" as const, id: "walk-shared-rig" },
        start: { in: { type: "world" as const }, place: { position: { x: 0, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
        fixed: true,
      };
      const a1 = {
        id: "actor-1",
        rig: { type: "reference" as const, target: "rig" as const, id: "walk-shared-rig" },
        start: { in: { type: "world" as const }, place: { position: { x: 2.5, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
        fixed: true,
      };
      return {
        ...TRIAL_SETTING,
        id: "equiv-demand-walk",
        end: atMoment("end"),
        bodies: opts.reversed ? [a1, a0] : [a0, a1],
        statements: [
          momentAt("start", 0),
          momentAt("reach", 1),
          ...(opts.extraMoment ? [momentAt("unrelated-mark", 1.5)] : []),
          momentAt("end", 2),
          { ...goalOnHeight("lift-0", atMoment("reach"), onBody("actor-0", "tip"), opts.y0), required: true },
          {
            ...goalOnHeight("lift-1", atMoment("reach"), onBody("actor-1", "tip"), opts.y1),
            ...(opts.requireHidden ? { required: true as const } : {}),
          },
        ],
      };
    };

    const events: { readonly type: string; readonly name: string }[] = [];
    const countExec = (name: string): number =>
      events.filter((e) => e.type === "execute" && e.name === name).length;
    using compiler = new AutoMovieCompiler({
      observe: (e) => { events.push({ type: e.type, name: e.name }); },
    });
    assert.ok(compiler.replace([actorRig, makeStaging({ y0: 0.25, y1: 0.2 })]).success);

    // 1. Equivalent effective demands share ONE playedContent execution (reordered/duplicate outputs).
    // Uses actual resolved coordinate label `"hinge.lift"` (`of.axis` per Kinematics `resolveDemand.ts`).
    events.length = 0;
    const m1 = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: {
        outputs: [
          { body: "actor-1", links: ["arm", "post"], channels: ["hinge.lift"] },
          { body: "actor-0", links: ["post"] },
        ],
      },
    });
    assert.ok(m1.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 1);
    const prep1 = AutoMovieKinematicsMotionPlaying.prepare({ motion: m1.value });
    assert.ok(prep1.success);
    const reach1 = prep1.value.read({ second: 1, side: "right", rates: false });
    const a1Reach = reach1.bodies[1];
    assert.ok(a1Reach?.type === "present");
    // Positive demand proof: `"hinge.lift"` was genuinely solved to a nonzero turn to reach y = 0.2.
    assert.ok(Math.abs(a1Reach.values[0]!) > 1e-3, `expected nonzero hinge.lift, got ${a1Reach.values[0]}`);

    events.length = 0;
    const m2 = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: {
        outputs: [
          { body: "actor-0", links: ["post", "post"] },
          { body: "actor-1", links: ["post"], channels: ["hinge.lift"] },
          { body: "actor-1", links: ["arm", "post"], channels: ["hinge.lift", "hinge.lift"] },
        ],
      },
    });
    assert.ok(m2.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 0);
    assert.equal(countExec("stagingCompilation.pose"), 0);
    assert.deepEqual(m2.value, m1.value);

    // Independent channel-only controls (`links: []` so no link-root demand interferes):
    // 1a. Valid resolved channel `"hinge.lift"` selects actor-1's coordinate and solves lift-1.
    events.length = 0;
    const mChannelValid = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: {
        outputs: [
          { body: "actor-1", links: [], channels: ["hinge.lift"] },
          { body: "actor-0", links: ["post"] },
        ],
      },
    });
    assert.ok(mChannelValid.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 1);
    const prepChannelValid = AutoMovieKinematicsMotionPlaying.prepare({ motion: mChannelValid.value });
    assert.ok(prepChannelValid.success);
    const a1ChannelValid = prepChannelValid.value.read({ second: 1, side: "right", rates: false }).bodies[1];
    assert.ok(a1ChannelValid?.type === "present");
    assert.ok(Math.abs(a1ChannelValid.values[0]!) > 1e-3);
    assert.equal(
      mChannelValid.value.unread?.some((u) => u.body === 1 && u.coordinates.includes(0)) ?? false,
      false,
    );

    events.length = 0;
    const mChannelValidDup = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: {
        outputs: [
          { body: "actor-0", links: ["post", "post"] },
          { body: "actor-1", links: [], channels: ["hinge.lift", "hinge.lift"] },
        ],
      },
    });
    assert.ok(mChannelValidDup.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 0);
    assert.equal(countExec("stagingCompilation.pose"), 0);
    assert.deepEqual(mChannelValidDup.value, mChannelValid.value);

    // 1b. Negative control: unresolved channel spelling `"hinge:lift"` with `links: []` selects
    // no channel on actor-1, leaving optional lift-1 unread and hinge.lift at rest (0), while
    // required lift-0 on actor-0 still solves.
    const mUnresolved = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: {
        outputs: [
          { body: "actor-1", links: [], channels: ["hinge:lift"] },
          { body: "actor-0", links: ["post"] },
        ],
      },
    });
    assert.ok(mUnresolved.success);
    const prepUnresolved = AutoMovieKinematicsMotionPlaying.prepare({ motion: mUnresolved.value });
    assert.ok(prepUnresolved.success);
    const reachUnresolved = prepUnresolved.value.read({ second: 1, side: "right", rates: false });
    const a0Unresolved = reachUnresolved.bodies[0];
    const a1Unresolved = reachUnresolved.bodies[1];
    assert.ok(a0Unresolved?.type === "present" && a1Unresolved?.type === "present");
    assert.ok(Math.abs(a0Unresolved.values[0]!) > 1e-3);
    assert.ok(Math.abs(a1Unresolved.values[0]!) < 1e-9);
    assert.equal(
      mUnresolved.value.unread?.some((u) => u.body === 1 && u.coordinates.includes(0)) ?? false,
      true,
    );

    // 1c. Independent root-link control (`links: ["post"], channels: []`): requesting root link
    // `"post"` demands actor-1's root unknown via `wayToLink`, pulling world-frame goal `lift-1`
    // and solving hinge.lift even without naming any channel.
    const mPostOnly = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: {
        outputs: [
          { body: "actor-1", links: ["post"], channels: [] },
          { body: "actor-0", links: ["post"] },
        ],
      },
    });
    assert.ok(mPostOnly.success);
    const prepPostOnly = AutoMovieKinematicsMotionPlaying.prepare({ motion: mPostOnly.value });
    assert.ok(prepPostOnly.success);
    const a1PostOnly = prepPostOnly.value.read({ second: 1, side: "right", rates: false }).bodies[1];
    assert.ok(a1PostOnly?.type === "present");
    assert.ok(Math.abs(a1PostOnly.values[0]!) > 1e-3);

    // Equivalent signed-zero point demands (-0 === 0) also share one play.
    events.length = 0;
    const p1 = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: { point: { second: 0, side: "right" } },
    });
    assert.ok(p1.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 1);
    events.length = 0;
    const p2 = compiler.staging.motion({
      staging: "equiv-demand-walk",
      demand: { point: { second: -0, side: "right" } },
    });
    assert.ok(p2.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 0);

    // 2. First active load vs retained undo (A -> B -> A) runs 0 pose, 0 report, 0 playedContent on undo.
    events.length = 0;
    const coldA = compiler.staging.compile({ staging: "equiv-demand-walk" });
    assert.ok(coldA.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 1);

    // Edit actor-1 only (A -> B) and revert (B -> A).
    events.length = 0;
    assert.ok(compiler.update(makeStaging({ y0: 0.25, y1: 0.35 })).success);
    const editedB = compiler.staging.compile({ staging: "equiv-demand-walk" });
    assert.ok(editedB.success);
    const editPoses = countExec("stagingCompilation.pose");
    assert.ok(editPoses >= 1);

    events.length = 0;
    assert.ok(compiler.update(makeStaging({ y0: 0.25, y1: 0.2 })).success);
    const undoneA = compiler.staging.compile({ staging: "equiv-demand-walk" });
    assert.ok(undoneA.success);
    assert.equal(countExec("stagingCompilation.playedContent"), 0);
    assert.equal(countExec("stagingCompilation.pose"), 0);
    assert.equal(countExec("stagingCompilation.report"), 0);
    assert.deepEqual(undoneA.value.report, coldA.value.report);

    // 3. Reversed actor order and unrelated statement insertion match fresh sessions exactly.
    for (const variant of [
      makeStaging({ y0: 0.25, y1: 0.2, extraMoment: true }),
      makeStaging({ y0: 0.25, y1: 0.2, reversed: true }),
    ]) {
      assert.ok(compiler.update(variant).success);
      const liveRes = compiler.staging.compile({ staging: "equiv-demand-walk" });
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace([actorRig, variant]).success);
      const freshRes = fresh.staging.compile({ staging: "equiv-demand-walk" });
      assert.deepEqual(liveRes, freshRes);
    }

    // 4. Positive control: a hidden required impossible goal on unrequested actor-1 forces demand expansion.
    assert.ok(compiler.update(makeStaging({ y0: 0.25, y1: 5, requireHidden: true })).success);
    const expanded = compiler.staging.compile({
      staging: "equiv-demand-walk",
      demand: { outputs: [{ body: "actor-0" }] },
    });
    assert.equal(expanded.success, false);
  });
});

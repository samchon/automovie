import type { IAutoMovieRig, IAutoMovieStagedMotion, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { bindPasses } from "../test/bindPasses";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { createRidingBarrier } from "../test/createRidingBarrier";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import type { IPlayedStaging } from "./IPlayedStaging";
import { compileStagingMotion } from "./compileStagingMotion";
import { reportPlayed } from "./reportPlayed";

test("each checked hinge supplies every eased piece to the final report without playing again", () => {
  const { rig } = createBarrierStaging().bodies[1]!;
  assert.equal(rig.type, "rig");
  const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
  for (const count of [2, 4]) {
    const bodies = Array.from({ length: count }, (_, i) =>
      placeBody("gate" + i, rig, {}, true));
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "gates", bodies, end: atMoment("end"),
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...bodies.map(({ id }, i) => ({
          type: "base" as const, id: "raise" + i, body: id, during: spanOf(atMoment("start")),
          pace: { type: "eased" as const },
          keys: [0, 30 + i].map((value, k) => ({
            at: atMoment(k ? "end" : "start"), values: [{ of: "hinge", axis: "lift", value }],
          })),
        })),
      ],
    };
    const compiled = compileStagingMotion({
      passes: { ...passes, reportStaging: () => assert.fail("Reporting is deferred.") },
      staging, continues: null, rig: () => assert.fail("The rig is inline."),
    });
    assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
    const basis = compiled.value.reportBasis;
    assert.ok(basis.type === "played");
    const ranges = basis.played.checked.ranges!;
    // A centred eased step has a rising, a middle and a falling cubic.
    // Match each actual played piece, including the duration after rounding.
    const { motion } = compiled.value;
    const pieces = motion.bodies.flatMap(({ coordinates }, body) => {
      const { times } = motion.curves[coordinates[0]!]!;
      return [...times].slice(1).map((end, i) => [body, 0, 0, times[i]!, end - times[i]!]);
    });
    assert.equal(pieces.length, 3 * count);
    assert.deepEqual(ranges.map(({ body, coordinate, order, start, seconds }) =>
      [body, coordinate, order, start, seconds]), pieces);
    const report = (change: number | null) => {
      const hits: number[] = [];
      const lower: number[] = [];
      const upper: number[] = [];
      const coefficients = pieces.map(() => [0, 0, 0, 0]);
      let calls = 0;
      const unexpected = (): never => assert.fail("A report must consume the finished movement.");
      const answer = reportPlayed({
        ...passes,
        checkBase: unexpected, solvePose: unexpected, moveMass: unexpected, writeMotion: unexpected,
        reportStaging: (_, props) => {
          ++calls;
          assert.equal(props.ranges, ranges);
          assert.equal(props.reads, basis.timed.reads);
          assert.equal(props.motion, compiled.value.motion);
          // Observe the comparison and each actual use of the extrema.
          // Merely fetching evidence and discarding it cannot satisfy this.
          return AutoMovieKinematicsStagingReporting.report({
            ...props,
            ranges: change === null ? [] : ranges.map((row, i) => ({
              ...row,
              seconds: i === change ? row.seconds / 2 : row.seconds,
              coefficients: new Proxy(row.coefficients, {
                get(target, key) {
                  if (key === "0" || key === "1" || key === "2" || key === "3")
                    ++coefficients[i]![Number(key)]!;
                  return Reflect.get(target, key, target);
                },
              }),
              get raw() {
                hits.push(i);
                return {
                  ...row.raw,
                  get least() { lower.push(i); return row.raw.least; },
                  get greatest() { upper.push(i); return row.raw.greatest; },
                };
              },
            })),
          });
        },
      }, compiled.value);
      assert.equal(calls, 1);
      const reused = change === null ? [] : pieces.flatMap((_, i) => i === change ? [] : [i]);
      assert.deepEqual(coefficients, pieces.map((_, i) =>
        change === null || i === change ? [0, 0, 0, 0] : [1, 1, 1, 1]));
      for (const trace of [hits, lower, upper]) assert.deepEqual(trace, reused);
      return answer;
    };
    const fresh = report(null);
    assert.deepEqual(fresh.report.limits, []);
    for (const change of [-1, 0, -1]) assert.deepEqual(report(change), fresh);
  }
});

test("the motion before the corrections is needed for implicit growth even without a list of corrections", (): void => {
  const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
  const played = compileStagingMotion({ passes, staging: createRidingBarrier(), continues: null, rig: () => assert.fail("Every rig is stated in place.") });
  assert.ok(played.success);
  const { motion } = played.value;
  const reported = (asked: IPlayedStaging) => {
    let laid: IAutoMovieStagedMotion | null | undefined;
    const { report } = reportPlayed({
      ...passes,
      writeMotion: () => assert.fail("A draft is no record."),
      reportStaging: (unit, props) => {
        laid = props.laid;
        return passes.reportStaging(unit, props);
      },
    }, asked);
    // The way of the sledge is met, though what it bears was corrected.
    const way = report.statements.find(({ statement }) => statement.path[0] === "slides");
    assert.ok(way !== undefined && way.answers.length > 0 && way.answers.every(({ outcome }) => outcome.type === "met"));
    const base = report.statements.find(({ statement }) => statement.path[0] === "barrier-rests");
    assert.ok(base);
    return { laid, growth: base.assumed.filter((one) => one.type === "growth"), corrections: report.corrections };
  };
  const implicit = reported(played.value);
  const { laid, growth, corrections } = reported(askCorrections(played.value));
  assert.equal(implicit.corrections, null);
  assert.ok(corrections?.some(({ body }) => body === "barrier"));
  assert.deepEqual(implicit.growth, [{ type: "growth" }]);
  assert.deepEqual(implicit.growth, growth);
  assert.ok(implicit.laid);
  assert.ok(Math.abs(liftOf(implicit.laid)) <= 0.1);
  assert.ok(laid);
  assert.ok(Math.abs(liftOf(laid)) <= 0.1, `${liftOf(laid)} deg before the corrections`);
  assert.ok(Math.abs(liftOf(motion) - 30) <= 0.1, `${liftOf(motion)} deg after them`);

  // With the growth time stated there is no implicit comparison to make.
  const source = createRidingBarrier();
  const stated = compileStagingMotion({
    passes, continues: null, rig: () => assert.fail("Every rig is stated in place."),
    staging: {
      ...source, id: "stated-growth",
      statements: source.statements.map((one) => one.type === "base"
        ? { ...one, correction: { fade: { before: 1, after: 1 } } }
        : one),
    },
  });
  assert.ok(stated.success);
  const explicit = reported(stated.value);
  assert.equal(explicit.laid, null);
  assert.equal(explicit.corrections, null);
  assert.deepEqual(explicit.growth, []);
  assert.ok(Math.abs(liftOf(stated.value.motion) - 30) <= 0.1);
  const listed = reported(askCorrections(stated.value));
  assert.ok(listed.laid);
  assert.ok(Math.abs(liftOf(listed.laid)) <= 0.1);
  assert.deepEqual(listed.growth, []);
});

function askCorrections(played: IPlayedStaging): IPlayedStaging {
  const { reportBasis } = played;
  assert.ok(reportBasis.type === "played");
  const { timed } = reportBasis;
  const staging = { ...timed.staging, staging: { ...timed.staging.staging, report: ["corrections" as const] } };
  return { ...played, reportBasis: { ...reportBasis, timed: { ...timed, staging } } };
}

/** The angle of the barrier at 1 s, in degrees. */
function liftOf(motion: IAutoMovieStagedMotion): number {
  const player = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(player.success);
  const barrier = player.value.read({ second: 1 }).bodies[1];
  assert.ok(barrier?.type === "present");
  return barrier.values[0]!;
}

test("only the requested simulation survives in the report when a cord changes how it follows", (): void => {
  const rig: IAutoMovieRig = {
    ...createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 2, sites: [] }),
    loose: [{
      type: "cord", id: "line", material: "surface", closed: false, radius: 0.01,
      density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
      rest: Float64Array.of(0, -0.1, 0, 0, -0.6, 0, 0, -1.1, 0),
      fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
    }],
  };
  const post = placeBody("post", rig, {}, true);
  const passes: AutoMovieKinematicsStepPlaying.IPasses = bindPasses();
  let before: IPlayedStaging | null = null;
  for (const strong of [false, true, false]) {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING, id: "cord", end: atMoment("end"),
      bodies: [strong ? { ...post, simulates: ["line"] } : post],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    };
    const calls: string[] = [];
    const played: ReturnType<typeof compileStagingMotion> = compileStagingMotion({
      staging, before, continues: null, rig: () => assert.fail("The rig is inline."),
      passes: {
        ...passes,
        simulateLoose: (unit, props) => {
          calls.push("simulation");
          return passes.simulateLoose(unit, props);
        },
        followLoose: (unit, props) => {
          calls.push("lag");
          return passes.followLoose(unit, props);
        },
      },
    });
    if (strong) {
      assert.equal(played.success, false);
      assert.ok(played.errors.some((e) => e.kind === "unsupported"));
      assert.deepEqual(calls, []);
      continue;
    }
    assert.ok(played.success, played.success ? "" : JSON.stringify(played.errors));
    before = played.value;
    const { report } = reportPlayed(passes, before);
    assert.deepEqual(calls, []);
    assert.equal(report.simulated, undefined);
  }
});

test("point conditions honor explicit left and right moment sides without shifting time (#8546)", (): void => {
  const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const speedX = {
    type: "rate" as const,
    of: {
      type: "distance" as const,
      from: { type: "world" as const },
      to: { type: "body" as const, body: "mover" },
      along: { x: 1, y: 0, z: 0 },
    },
  };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "sided-moment",
    end: atMoment("end"),
    bodies: [placeBody("mover", rig, {}, true)],
    statements: [
      momentAt("start", 0),
      momentAt("mid", 1),
      momentAt("end", 2),
      {
        type: "path",
        id: "launch",
        during: spanOf(atMoment("mid"), atMoment("end")),
        pace: { type: "even", ramp: 0 },
        course: {
          type: "points",
          frame: { type: "body", body: "mover" },
          in: { type: "world" },
          attitude: { type: "free" },
          points: [
            { place: { x: 0, y: 0, z: 0 }, velocity: { x: 2, y: 0, z: 0 } },
            { place: { x: 2, y: 0, z: 0 }, velocity: { x: 2, y: 0, z: 0 } },
          ],
        },
      },
      {
        type: "condition",
        id: "default-side",
        when: { type: "moment", at: atMoment("mid") },
        that: { type: "within", measure: speedX, within: { least: -0.1, most: 0.1 } },
      },
      {
        type: "condition",
        id: "explicit-left",
        when: { type: "moment", at: atMoment("mid"), side: "left" },
        that: { type: "within", measure: speedX, within: { least: -0.1, most: 0.1 } },
      },
      {
        type: "condition",
        id: "explicit-right",
        when: { type: "moment", at: atMoment("mid"), side: "right" },
        that: { type: "within", measure: speedX, within: { least: 1.9, most: 2.1 } },
      },
      {
        type: "condition",
        id: "wrong-right",
        when: { type: "moment", at: atMoment("mid"), side: "right" },
        that: { type: "within", measure: speedX, within: { least: -0.1, most: 0.1 } },
      },
    ],
  };
  const passes = bindPasses();
  const compiled = compileStagingMotion({
    passes,
    staging,
    continues: null,
    rig: () => assert.fail("All rigs are inline."),
  });
  assert.ok(compiled.success, compiled.success ? "" : JSON.stringify(compiled.errors));
  const { report } = reportPlayed(passes, compiled.value);
  const outcomeOf = (id: string) =>
    report.statements.find(({ statement }) => statement.path[0] === id)?.answers[0]?.outcome.type;
  assert.equal(outcomeOf("default-side"), "met");
  assert.equal(outcomeOf("explicit-left"), "met");
  assert.equal(outcomeOf("explicit-right"), "met");
  assert.equal(outcomeOf("wrong-right"), "nearest");
});

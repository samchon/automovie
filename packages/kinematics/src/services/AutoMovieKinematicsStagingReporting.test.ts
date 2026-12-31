import type { AutoMovieResolvedNumbers, IAutoMovieResolvedStatement, IAutoMovieRig, IAutoMovieStagedMotion, IAutoMovieStagingAssumed, IAutoMovieStagingAttitude, IAutoMovieStagingReport } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../internal/curve-writing/lineCurve";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawChain } from "../internal/test/drawChain";
import { drawFollowers } from "../internal/test/drawFollowers";
import { stageBases } from "../internal/test/stageBases";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { writeBoom } from "../internal/test/writeBoom";
import type { AutoMovieKinematicsBaseChecking } from "./AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsStagingReporting } from "./AutoMovieKinematicsStagingReporting";

/** The value of the one joint at the begin, in the middle and at the end of two seconds, each with its rate. */
type Course = readonly { readonly value: number; readonly rate: number }[];

describe("What a motion shows of a way that a joint follows", (): void => {
  const slide = drawChain("slide", [{ length: 0, motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] } }]);
  const hinge = drawChain("hinge", [{ length: 1 }]);
  // A metre in two seconds, once evenly and once a quarter of a metre ahead in the middle.
  const even: Course = [{ value: 0, rate: 0.5 }, { value: 0.5, rate: 0.5 }, { value: 1, rate: 0.5 }];
  const ahead: Course = [{ value: 0, rate: 0.5 }, { value: 0.75, rate: 0.5 }, { value: 1, rate: 0.5 }];
  const swing: Course = [{ value: 0, rate: 0 }, { value: 30, rate: 0 }, { value: 0, rate: 0 }];

  const standing = lineCurve("attitude", 0, 2, [0, 0, 0, 1], [0, 0, 0, 1]);
  const line = lineCurve("place", 0, 2, [0, 0, 0], [0, 0, 1]);
  const spot = lineCurve("place", 0, 2, [0, 0, 0], [0, 0, 0]);

  /** The answers for a way of the link behind the joint. */
  const answers = (props: {
    readonly rig: IAutoMovieRig;
    readonly played: Course;
    /** The course of the joint before any correction. */
    readonly laid: Course;
    readonly attitude: AutoMovieResolvedNumbers<IAutoMovieStagingAttitude>;
    /** Where the way leads the link, or `null` when nobody tells it. */
    readonly led: Pick<AutoMovieKinematicsBaseChecking.IWanted, "place" | "attitude"> | null;
  }): IAutoMovieStagingReport["statements"][number]["answers"] => {
    const move = (course: Course) => {
      const plain = stageBases([props.rig], [[]], [{
        from: 0, to: 2, root: [[0, TRIAL_ORIGIN], [2, TRIAL_ORIGIN]],
        keys: course.map((one, second) => [second, [{ of: "joint-1", ...one }]] as const),
      }], 2);
      const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...plain, carried: [] }));
      return { ...plain, motion: acceptStaged(AutoMovieKinematicsMotionWriting.write({ staging: plain.staging, schedule: plain.schedule, pieces, loose: [], events: [] })) };
    };
    const { staging, schedule, reads, motion } = move(props.played);
    const [base] = staging.statements;
    assert.ok(base);
    const at = { type: "instant", id: "plain" } as const;
    const way: IAutoMovieResolvedStatement = {
      ...base, address: { path: ["way"], passes: [] }, coordinates: [], moments: Int32Array.of(0, 1), from: 0, to: 1,
      frames: [
        { type: "fixed", body: 0, link: 1, site: -1, transform: TRIAL_ORIGIN },
        { type: "fixed", body: -1, link: -1, site: -1, transform: TRIAL_ORIGIN },
      ],
      statement: {
        type: "path", id: "way", during: { type: "interval", from: at, to: at }, pace: { type: "even", ramp: 0 },
        course: {
          type: "points", frame: { type: "body", body: "body-0", frame: "link-1" }, in: { type: "world" }, attitude: props.attitude,
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 1 } }],
        },
      },
    };
    const number: number = staging.statements.length;
    const told = acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging: { ...staging, statements: [...staging.statements, way] }, schedule, motion, laid: move(props.laid).motion,
      reads: { ...reads, statements: [...reads.statements, reads.statements[0]!] },
      wanted: props.led === null ? [] : [{ statement: number, target: 0, ...props.led }],
      masses: [], held: [], rounds: [], untested: [], assumed: [],
    }));
    return told.statements[number]!.answers;
  };
  const free = { type: "free" } as const;

  test("a motion that keeps it has met it, however its joint would have gone without a correction", (): void => {
    const found = answers({ rig: slide, played: even, laid: ahead, attitude: free, led: { place: line, attitude: null } });
    assert.deepEqual(found.map(({ part, outcome }) => [part, outcome.type]), [["place", "met"]]);
  });

  test("a motion that leaves it has missed it, also when nothing was corrected", (): void => {
    const missed = answers({ rig: slide, played: ahead, laid: ahead, attitude: free, led: { place: line, attitude: null } })
      .filter(({ outcome }) => outcome.type !== "met");
    assert.equal(missed.length, 1);
    const [{ outcome, worst }] = missed as [typeof missed[number]];
    assert.ok(outcome.type === "nearest" && outcome.remains.unit === "m");
    assert.ok(Math.abs(outcome.remains.value - 0.25) <= 0.001, `${outcome.remains.value} m`);
    assert.ok(worst !== null && Math.abs(worst - 1) <= 0.05, `at ${worst} s`);
  });

  test("a link that turns away from the stated attitude at its place has missed the heading alone", (): void => {
    const missed = answers({
      rig: hinge, played: swing, laid: swing, attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } }, led: { place: spot, attitude: standing },
    }).filter(({ outcome }) => outcome.type !== "met");
    assert.deepEqual(missed.map(({ part }) => part), ["heading"]);
    const [{ outcome }] = missed as [typeof missed[number]];
    assert.ok(outcome.type === "nearest" && Math.abs(outcome.remains.value - 30) <= 0.1, JSON.stringify(outcome));
  });

  test("a way of which nobody tells where it leads is untested and never met", (): void => {
    const found = answers({ rig: slide, played: even, laid: even, attitude: free, led: null });
    assert.deepEqual(found.map(({ part, outcome }) => [part, outcome.type]), [["place", "untested"]]);
  });
});

describe("What a motion shows of its staging", (): void => {
  const report = (
    highest: number, laid: IAutoMovieStagedMotion | null = null, assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[] = [],
  ): IAutoMovieStagingReport => {
    const { staging, schedule, motion } = writeBoom(highest);
    const asking: typeof staging = { ...staging, staging: { ...staging.staging, report: ["corrections", "comfort", "removed"] } };
    return acceptStaged(AutoMovieKinematicsStagingReporting.report({ staging: asking, schedule, motion, laid, masses: [], held: [], rounds: [], untested: [], assumed }));
  };

  test("a range that is left between two knots stands in it", (): void => {
    const boom = report(50).limits.filter(({ limit }) => limit.body === "excavator" && limit.part === "boom");
    const found = boom.find(({ limit }) => limit.field === "range");
    assert.ok(found);
    assert.ok(boom.some(({ limit, answer }) => limit.field === "speed" && answer.outcome.type === "nearest"));
    assert.notEqual(found.answer.outcome.type, "met");
    const { outcome } = found.answer;
    assert.equal(found.limit.field, "range");
    assert.ok(outcome.type === "nearest");
    // The parabola reaches 50 degrees at 3 s. The boom stops at 45 degrees.
    assert.ok(Math.abs(outcome.remains.value - 5) < 1e-10, JSON.stringify(outcome));
  });

  test("a motion inside every range has no limit to report", (): void => {
    const { limits, motion } = report(30);
    assert.equal(limits.filter(({ limit }) => limit.part === "boom" && limit.field === "range").length, 0);
    assert.equal(motion, writeBoom(30).motion.digest);
  });

  test("a measured border and the laws of a rod and of a swing are judged as the solve keeps them", (): void => {
    const border = { pole: { x: 0, y: 1, z: 0 }, from: { x: 0, y: 0, z: 1 }, rows: [{ at: 0, most: 50 }] };
    /** Lean the mast by an angle whose parts are as 3 to 4, while the crank turns. */
    const lean = (angle: number, more: readonly { readonly of: string; readonly value: number }[] = []): IAutoMovieStagingReport["limits"] => {
      const mast = (share: number) => [{ of: "mast", axis: "x", value: 0.6 * share * angle }, { of: "mast", axis: "y", value: 0.8 * share * angle }];
      const { staging, schedule, ...rest } = stageBases([drawFollowers(border)], [[]], [
        { from: 0, to: 4, root: [[0, TRIAL_ORIGIN], [4, TRIAL_ORIGIN]], keys: [[0, mast(0)], [2, mast(1)], [4, mast(0)]] },
        { from: 0, to: 4, keys: [[0, [{ of: "crank", value: 0 }, ...more.map((one) => ({ ...one, value: 0 }))]], [4, [{ of: "crank", value: 400 }, ...more]]] },
      ], 5);
      const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ staging, schedule, ...rest, carried: [] }));
      const motion = acceptStaged(AutoMovieKinematicsMotionWriting.write({ staging, schedule, pieces, loose: [], events: [] }));
      return acceptStaged(AutoMovieKinematicsStagingReporting.report({ staging, schedule, motion, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [] }))
        .limits;
    };
    const names = (limits: IAutoMovieStagingReport["limits"]): readonly string[] =>
      limits.map(({ limit }) => `${limit.part}.${limit.field}`);
    assert.deepEqual(lean(49), []);
    const exceeded = lean(52);
    assert.deepEqual(names(exceeded), ["mast.border"]);
    assert.equal(exceeded[0]!.answer.outcome.type, "nearest");
    const limits = lean(49, [{ of: "piston", value: -0.1 }]);
    // The crank and piston start together, then cross the rod law during the turn.
    // Each missed interval or undecided boundary gets its own answer.
    let end: number = 0;
    for (const { limit, answer } of limits) {
      assert.deepEqual([limit.part, limit.field], ["drive", "rod"]);
      assert.ok(answer.interval.start > 0 && answer.interval.start >= end);
      assert.ok(answer.outcome.type === "nearest" || answer.outcome.type === "undecided");
      end = answer.interval.end;
    }
    // Halfway the shaft is near its inner dead centre but the piston has travelled
    // only half its stroke. At 400 degrees the shaft has passed its outer one.
    for (const second of [2, 4]) {
      const missed = limits.filter(({ answer: { interval, outcome } }) =>
        interval.start <= second && second < interval.end && outcome.type === "nearest");
      assert.deepEqual(names(missed), ["drive.rod"]);
    }
  });

  test("a joint that is late by less than an instant keeps its speed, and in a longer phase the same excess is told", (): void => {
    const rig = drawChain("slide", [{ length: 0, motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0, speed: 1 }] } }]);
    /** The seconds in which a slide at an even speed is told to be too fast, over phases of one and of four seconds. */
    const told = (speed: number): readonly (readonly [number, number])[] => {
      const { schedule, ...plain } = stageBases([rig], [[]], [{
        from: 0, to: 5, root: [[0, TRIAL_ORIGIN], [5, TRIAL_ORIGIN]],
        keys: [0, 1, 5].map((second) => [second, [{ of: "joint-1", value: speed * second, rate: speed }]] as const),
      }], 5);
      const phases = ([[0, 1], [1, 5]] as const).map(([start, end], index) => ({ interval: { start, end }, from: index, to: index + 1, relations: Int32Array.of() }));
      const pieces = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...plain, schedule, carried: [] }));
      const motion = acceptStaged(AutoMovieKinematicsMotionWriting.write({ staging: plain.staging, schedule, pieces, loose: [], events: [] }));
      return acceptStaged(AutoMovieKinematicsStagingReporting.report({
        staging: plain.staging, schedule: { ...schedule, phases }, motion, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
      })).limits.filter(({ limit }) => limit.field === "speed").map(({ answer: { interval } }) => [interval.start, interval.end]);
    };
    // One instant is 0.001 s, so the first phase lets a thousandth of the speed through and the second a quarter of it.
    assert.deepEqual(told(1.0002), []);
    assert.deepEqual(told(1.0005), [[1, 5]]);
    assert.deepEqual(told(1.002), [[0, 1], [1, 5]]);
  });

  test("every instant has its entry", (): void => {
    assert.equal(report(30).statements.length, writeBoom(30).staging.statements.length);
  });

  test("wanted seconds that gave way are a wish that is missed", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const duration: number = staging.durations.findIndex(({ statement }) => statement !== null);
    const { statements } = acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging, schedule: { ...schedule, missed: [{ duration, by: 0.8 }] }, motion, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
    }));
    const { outcome, wish } = statements.flatMap(({ answers }) => answers).find(({ part }) => part === "prefers")!;
    assert.deepEqual([wish, outcome], [true, { type: "nearest", remains: { value: 0.8, unit: "s" }, against: [] }]);
  });

  test("a statement whose moment nothing gives is untested, and the rest is told", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const [first] = staging.statements;
    assert.ok(first);
    const event: IAutoMovieResolvedStatement = { ...first, address: { path: ["falls"], passes: [] }, statement: { ...first.statement, id: "falls" } as IAutoMovieResolvedStatement["statement"], from: -1, to: -1 };
    const told = acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging: { ...staging, statements: [...staging.statements, event] }, schedule, motion, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
    }));
    assert.equal(told.statements.length, staging.statements.length + 1);
    const last = told.statements.at(-1);
    assert.ok(last && last.answers.length > 0 && last.answers.every(({ outcome }) => outcome.type === "untested"));
  });

  test("a begin that was assumed stands at its statement and at no other", (): void => {
    const what: IAutoMovieStagingAssumed = { type: "start", coordinates: [{ body: "excavator", of: "boom" }], roots: [], taken: 1.5 };
    const { statements } = report(30, null, [{ statement: 1, what }]);
    statements.forEach((statement, index) => assert.deepEqual(statement.assumed.filter((one) => one.type === "start"), index === 1 ? [what] : []));
  });

  test("the difference to the motion before is measured at its greatest", (): void => {
    const { corrections } = report(33, writeBoom(30).motion);
    assert.ok(corrections?.length === 1);
    const [only] = corrections;
    assert.equal(only?.coordinate?.of, "boom");
    assert.ok(only && only.worst !== null && only.most !== null);
    assert.ok(Math.abs(Math.abs(only.most.value) - 3) < 0.01 && Math.abs(only.worst - 3) < 0.1);
    assert.deepEqual(report(30, writeBoom(30).motion).corrections, []);
  });

  test("the strength of a coordinate is told only when effort is asked for", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const ask = (effort: boolean): readonly string[] => acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging: { ...staging, staging: { ...staging.staging, report: effort ? ["effort"] : [] } }, schedule, motion, laid: null, masses: [], held: [], rounds: [], assumed: [],
      untested: [{ of: { type: "limit", body: "excavator", part: "winch", field: "strength", limit: { value: 1, unit: "share" } }, interval: motion.interval, missing: "a mass" }],
    })).limits.filter(({ limit }) => limit.field === "strength").map(({ limit }) => limit.part);
    assert.deepEqual(ask(false), []);
    assert.ok(ask(true).includes("winch"));
  });

  test("a balance that the last check found missed is a limit of the report", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const of = { type: "limit", body: "excavator", part: "undercarriage", field: "support", limit: { value: 0, unit: "m" } } as const;
    const found = { interval: motion.interval, worst: motion.interval.end, remains: { value: -0.2, unit: "m" } } as const;
    const { limits } = acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging, schedule, motion, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [], violations: [{ of, statement: -1, bodies: Int32Array.of(0), ...found }],
    }));
    assert.deepEqual(limits.filter(({ limit }) => limit.field === "support"), [
      { limit: of, answer: { interval: found.interval, part: null, outcome: { type: "nearest", remains: found.remains, against: [] }, worst: found.worst } },
    ]);
  });

  test("a part that nobody asked for is named as such and not as empty", (): void => {
    const { staging, schedule, motion } = writeBoom(33);
    const told = acceptStaged(AutoMovieKinematicsStagingReporting.report({ staging, schedule, motion, laid: writeBoom(30).motion, masses: [], held: [], rounds: [], untested: [], assumed: [] }));
    assert.deepEqual([told.asked, told.corrections, told.comfort], [[], null, null]);
    assert.ok(told.statements.every(({ removed }) => removed === null));
    assert.deepEqual(report(33, writeBoom(30).motion).asked, ["corrections", "comfort", "removed"]);
  });

  test("onCorrections and previousCorrections reuse excursion facts with zero calls when unused and preserve edit/restore parity", (): void => {
    const base = writeBoom(30);
    const edited = writeBoom(33);
    let skippedCalls = 0;
    acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging: base.staging, schedule: base.schedule, motion: base.motion, laid: null,
      masses: [], held: [], rounds: [], untested: [], assumed: [],
      onCorrections: () => { ++skippedCalls; },
    }));
    assert.equal(skippedCalls, 0);

    const asking = { ...edited.staging, staging: { ...edited.staging.staging, report: ["corrections" as const] } };
    let captured: AutoMovieKinematicsStagingReporting.ICorrectionFacts | undefined;
    let captureCalls = 0;
    const first = acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging: asking, schedule: edited.schedule, motion: edited.motion, laid: base.motion,
      masses: [], held: [], rounds: [], untested: [], assumed: [],
      onCorrections: (facts) => { ++captureCalls; captured = facts; },
    }));
    assert.equal(captureCalls, 1);
    assert.ok(captured !== undefined);
    const reused = acceptStaged(AutoMovieKinematicsStagingReporting.report({
      staging: asking, schedule: edited.schedule, motion: edited.motion, laid: base.motion,
      masses: [], held: [], rounds: [], untested: [], assumed: [],
      previousCorrections: captured,
    }));
    assert.deepEqual(reused.corrections, first.corrections);
  });
});

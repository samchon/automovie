import type { IAutoMovieResolvedStatement, IAutoMovieStagedMotion, IAutoMovieStagingAssumed, IAutoMovieStagingReport } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { drawFollowers } from "../internal/test/drawFollowers";
import { stageBases } from "../internal/test/stageBases";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { writeBoom } from "../internal/test/writeBoom";
import { AutoMovieKinematicsBaseLaying } from "./AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsMotionWriting } from "./AutoMovieKinematicsMotionWriting";
import { AutoMovieKinematicsStagingReporting } from "./AutoMovieKinematicsStagingReporting";

describe("What a motion shows of its staging", (): void => {
  const report = (
    highest: number, laid: IAutoMovieStagedMotion | null = null, assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[] = [],
  ): IAutoMovieStagingReport => {
    const { staging, schedule, motion } = writeBoom(highest);
    const asking: typeof staging = { ...staging, staging: { ...staging.staging, report: ["corrections", "comfort", "removed"] } };
    return acceptStaged(AutoMovieKinematicsStagingReporting.report({ staging: asking, schedule, motion, laid, masses: [], held: [], rounds: [], untested: [], assumed }));
  };

  test("a range that is left between two knots stands in it", (): void => {
    const found = report(50).limits.find(({ limit }) => limit.body === "excavator" && limit.part === "boom");
    assert.ok(found);
    assert.notEqual(found.answer.outcome.type, "met");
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

  test("every instant has its entry", (): void => {
    assert.equal(report(30).statements.length, writeBoom(30).staging.statements.length);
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
    assert.ok(only && Math.abs(Math.abs(only.most.value) - 3) < 0.01 && Math.abs(only.worst - 3) < 0.1);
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
});

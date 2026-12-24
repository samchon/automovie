import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportStatement,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITakeVerdict } from "../structures/ITakeVerdict";
import { judgeTake } from "./judgeTake";

const location: IAutoMovieCompilerLocation = { file: "test.ts", line: 1, column: 1 };
const interval = { start: 0, end: 2 };
const remains = { value: 0.4, unit: "m" } as const;
const limit: IAutoMovieStagingOpponent =
  { type: "limit", body: "crate", part: "lid", field: "range", limit: { value: 90, unit: "deg" } };

/** A statement of which the judge reads nothing but its kind and its demand. */
function statement(
  type: IAutoMovieStagingStatement["type"],
  more: object = {},
): IAutoMovieStagingStatement {
  return { type, id: "it", location, ...more } as unknown as IAutoMovieStagingStatement;
}

const answer = (outcome: IAutoMovieStagingOutcome): IAutoMovieStagingAnswer =>
  ({ interval, part: null, outcome, worst: 1 });
const missed = (against: readonly IAutoMovieStagingOpponent[] = []): IAutoMovieStagingAnswer =>
  answer({ type: "nearest", remains, against });
const MET: IAutoMovieStagingAnswer = answer({ type: "met", remains: { value: 0, unit: "m" }, by: "proof" });
const UNTESTED: IAutoMovieStagingAnswer = answer({ type: "untested", missing: "mass" });
const UNDECIDED: IAutoMovieStagingAnswer = answer({ type: "undecided", reason: "No bound." });
const IMPOSSIBLE: IAutoMovieStagingAnswer = answer({ type: "impossible", remains, against: [limit], reason: "Too far." });

function reported(
  answers: readonly IAutoMovieStagingAnswer[],
  more: Partial<IAutoMovieStagingReportStatement> = {},
): IAutoMovieStagingReportStatement {
  return { statement: { path: ["it"], passes: [] }, location, answers, unread: [], assumed: [], removed: null, ...more };
}

/** A motion of nothing and its empty report. */
const judged: IAutoMovieStagingCompilation = {
  motion: { type: "staged-motion", staging: "test", digest: "", interval, curves: [], bodies: [], orders: [], relations: [], events: [], instants: [] },
  report: { type: "staging-report", staging: "test", motion: "", asked: [], statements: [], corrections: null, limits: [], pairs: [], comfort: null, rounds: [] },
};

function judge(
  report: Partial<IAutoMovieStagingReport>,
  statements: readonly IAutoMovieStagingStatement[] = [],
  instants: IAutoMovieStagedMotion["instants"] = [],
): ITakeVerdict {
  return judgeTake({
    statements,
    compilation: { motion: { ...judged.motion, instants }, report: { ...judged.report, ...report } },
  });
}

describe("judgeTake", (): void => {
  test("a missed demand fails, an open one is unverified, and a missed wish is a note", (): void => {
    const demands = [
      statement("relation"), statement("path"), statement("meeting"), statement("condition"),
      statement("coupling"), statement("choice"), statement("goal", { required: true }),
    ];
    const wishes = [statement("goal"), statement("keys"), statement("base"), statement("addition"), statement("instant")];
    for (const [answered, asDemand] of [
      [MET, "passed"], [missed(), "failed"], [IMPOSSIBLE, "failed"], [UNTESTED, "unverified"], [UNDECIDED, "unverified"],
    ] as const) {
      for (const one of demands)
        assert.equal(judge({ statements: [reported([answered])] }, [one]).outcome, asDemand, `${one.type}, ${answered.outcome.type}`);
      for (const one of wishes) {
        const { outcome, findings } = judge({ statements: [reported([answered])] }, [one]);
        assert.equal(outcome, "passed", one.type);
        assert.deepEqual(findings.map(({ level }) => level), answered === MET ? [] : ["note"]);
      }
    }
  });

  test("a contact that no author wrote is judged like one that was", (): void => {
    assert.equal(judge({ statements: [reported([missed()], { statement: { path: ["it", "touch-0"], passes: [] } })] }, [statement("influence")]).outcome, "failed");
  });

  test("a manner excuses a miss only when nothing else stands against it", (): void => {
    const statements = [statement("relation"), { ...statement("manner"), id: "clumsy" }];
    const clumsy: IAutoMovieStagingOpponent = { type: "statement", statement: { path: ["clumsy"], passes: [] } };
    const outcome = (against: readonly IAutoMovieStagingOpponent[]) =>
      judge({ statements: [reported([missed(against)])] }, statements).outcome;
    assert.equal(outcome([clumsy]), "passed");
    assert.equal(outcome([clumsy, limit]), "failed");
    assert.equal(outcome([]), "failed");
  });

  test("a miss that the composition announces is a note", (): void => {
    const compilation = { motion: judged.motion, report: { ...judged.report, statements: [reported([missed()])] } };
    assert.equal(judgeTake({ statements: [statement("path")], compilation, misses: ["it"] }).outcome, "passed");
    assert.equal(judgeTake({ statements: [statement("path")], compilation, misses: ["another"] }).outcome, "failed");
  });

  test("a limit and a pair fail for any body, and an untested pair is never clear", (): void => {
    for (const body of ["person", "dog", "crate"]) {
      assert.equal(judge({ limits: [{ limit: { ...limit, body }, answer: missed() }] }).outcome, "failed");
      assert.equal(judge({ pairs: [{ a: body, b: body, meeting: null, least: null, answer: UNTESTED }] }).outcome, "unverified");
      assert.equal(judge({ pairs: [{ a: body, b: "wall", meeting: null, least: remains, answer: missed() }] }).outcome, "failed");
    }
  });

  test("a moment that never came fails, and a field that nothing read is unverified", (): void => {
    assert.equal(judge({}, [], [{ statement: { path: ["lands"], passes: [] }, second: null }]).outcome, "failed");
    assert.equal(judge({}, [], [{ statement: { path: ["lands"], passes: [] }, second: 1 }]).outcome, "passed");
    assert.equal(judge({ statements: [reported([MET], { unread: ["load"] })] }, [statement("relation")]).outcome, "unverified");
  });

  test("the stronger finding decides, and each keeps its place, second, size and opponents", (): void => {
    const { outcome, findings } = judge({
      statements: [reported([UNTESTED]), reported([IMPOSSIBLE], { statement: { path: ["walks", "it"], passes: [3] } })],
      rounds: [{ work: "clearance", bodies: ["crate"], interval, rounds: 8, remains }],
    }, [statement("relation")]);
    assert.equal(outcome, "failed");
    assert.deepEqual(findings.map(({ level }) => level), ["unverified", "failed", "note"]);
    assert.deepEqual(findings[1], {
      level: "failed", subject: "walks/it#3", interval, worst: 1, remains, against: ["range of lid of crate"], reason: "Too far.",
    });
  });
});

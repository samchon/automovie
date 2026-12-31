import type {
  IAutoMovieStagingAnswer, IAutoMovieStagingOpponent, IAutoMovieStagingOutcome, IAutoMovieStagingReport,
  IAutoMovieStagingReportStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { reportStagingFindings } from "./reportStagingFindings";

function answer(outcome: IAutoMovieStagingOutcome, part: string | null = null): IAutoMovieStagingAnswer {
  return { interval: { start: 1, end: 2 }, part, outcome, worst: outcome.type === "untested" ? null : 1.5 };
}

function statement(id: string, answers: readonly IAutoMovieStagingAnswer[],
  rest: Partial<IAutoMovieStagingReportStatement> = {}): IAutoMovieStagingReportStatement {
  return {
    statement: { path: ["round", id], passes: [2] }, location: { file: "scene.ts", line: 4, column: 3 },
    answers, unread: [], assumed: [], removed: null, ...rest,
  };
}

function report(parts: Partial<IAutoMovieStagingReport>): IAutoMovieStagingReport {
  return {
    type: "staging-report", staging: "yard", motion: "digest",
    asked: [], statements: [], corrections: null, limits: [], pairs: [], comfort: null, rounds: [], ...parts,
  };
}

function print(parts: Partial<IAutoMovieStagingReport>): string[] {
  const lines: string[] = [];
  reportStagingFindings(report(parts), (line) => { lines.push(line); });
  return lines;
}

const REACH: IAutoMovieStagingOpponent =
  { type: "limit", body: "crane", part: "boom", field: "range", limit: { value: 80, unit: "deg" } };

test("answers that gave way to one limit stand in one group, and an answer that nobody opposed alone", (): void => {
  assert.deepEqual(print({
    statements: [
      statement("lift", [answer({ type: "nearest", remains: { value: 0.2, unit: "m" }, against: [REACH] }, "y")]),
      statement("alone", [answer({ type: "untested", missing: "a mass" })]),
      statement("turn", [answer({
        type: "impossible", remains: { value: 5, unit: "deg" }, against: [REACH], reason: "The boom ends there.",
      })]),
      statement("reached", [answer({ type: "met", remains: { value: 0, unit: "m" }, by: "proof" })]),
    ],
  }), [
    "staging yard limit crane boom range 80 deg",
    "  nearest statement round/lift#2 y from 1 to 2 s, worst at 1.5 s: misses 0.2 m (scene.ts:4:3)",
    "  impossible statement round/turn#2 from 1 to 2 s, worst at 1.5 s: misses 5 deg: The boom ends there. (scene.ts:4:3)",
    "staging yard statement round/alone#2",
    "  untested statement round/alone#2 from 1 to 2 s: needs a mass (scene.ts:4:3)",
  ]);
});

test("a limit of contacts names their statements, and a met limit or pair is silent", (): void => {
  const limit = {
    type: "limit", body: "crane", part: "hook", field: "grip", limit: { value: 80, unit: "deg" },
    contacts: [{ path: ["lean"], passes: [] }, { path: ["round", "rest"], passes: [2] }],
    unstated: [{ path: ["hold"], passes: [] }, { path: ["brace"], passes: [1, 3] }],
  } as const;
  const met: IAutoMovieStagingOutcome = { type: "met", remains: { value: 0, unit: "deg" }, by: "proof" };
  assert.deepEqual(print({
    limits: [
      { limit, answer: answer({ type: "nearest", remains: { value: 2, unit: "deg" }, against: [] }) },
      { limit: { ...limit, part: "boom" }, answer: answer(met) },
    ],
    pairs: [{ a: "crane", b: "wall", meeting: null, least: null, answer: answer(met) }],
  }), [
    "staging yard limit crane hook grip 80 deg at statement lean at statement round/rest#2"
      + " (capacity unstated: statement hold, statement brace#1.3)",
    "  nearest limit crane hook grip 80 deg at statement lean at statement round/rest#2"
      + " (capacity unstated: statement hold, statement brace#1.3) from 1 to 2 s, worst at 1.5 s: misses 2 deg",
  ]);
});

test("a field that nobody read, an untested pair and a missed wish are told", (): void => {
  assert.deepEqual(print({
    statements: [
      statement("push", [], { unread: ["pace"] }),
      statement("glance", [answer({ type: "nearest", remains: { value: 3, unit: "deg" }, against: [] })], { wish: true }),
    ],
    pairs: [{ a: "crane", b: "wall", meeting: null, least: null, answer: answer({ type: "untested", missing: "clearance" }) }],
  }), [
    "staging yard statement round/push#2",
    "  unread pace (scene.ts:4:3)",
    "staging yard wish, statement round/glance#2",
    "  nearest wish, statement round/glance#2 from 1 to 2 s, worst at 1.5 s: misses 3 deg (scene.ts:4:3)",
    "staging yard pair crane wall",
    "  untested pair crane wall from 1 to 2 s: needs clearance",
  ]);
});

test("open questions, assumptions, shortened additions and unsettled work are told, and success is silent", (): void => {
  assert.deepEqual(print({}), []);
  const lines: string[] = print({
    statements: [statement("nod", [answer({ type: "undecided", reason: "The budget ended." })],
      { assumed: [{ type: "duration" }], removed: 0.25 })],
    rounds: [{
      work: "load", bodies: ["crane", "wall"], interval: { start: 0, end: 3 }, rounds: 8, remains: { value: 0.01, unit: "m" },
    }],
  });
  assert.deepEqual(lines, [
    "staging yard statement round/nod#2",
    "  undecided statement round/nod#2 from 1 to 2 s, worst at 1.5 s: The budget ended. (scene.ts:4:3)",
    "  removed the share 0.25 of the addition (scene.ts:4:3)",
    '  assumed {"type":"duration"} (scene.ts:4:3)',
    "staging yard work load",
    "  unsettled crane, wall from 0 to 3 s: 0.01 m still changed after 8 rounds",
  ]);
});

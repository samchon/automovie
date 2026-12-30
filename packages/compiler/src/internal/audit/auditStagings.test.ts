import type {
  IAutoMovieCompilerFinding,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingAudit,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingReportStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { finding } from "../diagnostics";
import { auditStagings } from "./auditStagings";

const MET: IAutoMovieStagingOutcome =
  { type: "met", remains: { value: 0, unit: "m" }, by: "proof" };
const MISSED: IAutoMovieStagingOutcome =
  { type: "nearest", remains: { value: 0.1, unit: "m" }, against: [] };
const OPEN: IAutoMovieStagingOutcome =
  { type: "undecided", reason: "The rounds ended." };
const UNTESTED: IAutoMovieStagingOutcome =
  { type: "untested", missing: "a mass" };

describe("auditStagings", () => {
  test("passes only what holds everywhere, and a miss outweighs an open answer", () => {
    for (const [outcomes, state] of [
      [[MET, MET], "passed"],
      [[MET, MISSED, OPEN], "failed"],
      [[MET, OPEN], "unverified"],
      [[UNTESTED], "unverified"],
    ] as const)
      assert.equal(audit({ statements: [statement(outcomes)] }).state, state);
  });

  test("judges the limits and the distances of any body", () => {
    const limit = {
      type: "limit", body: "cart", part: "axle", field: "speed",
      limit: { value: 90, unit: "deg/s" },
    } as const;
    const pair = { a: "horse", b: "cart", meeting: null, least: null } as const;
    const found: IAutoMovieStagingAudit = audit({
      limits: [{ limit, answer: answer(MISSED) }],
      pairs: [
        { ...pair, answer: answer(MET) },
        { ...pair, answer: answer(UNTESTED) },
      ],
    });
    assert.equal(found.state, "failed");
    assert.deepEqual(
      found.items.map(({ staging, state, judged }) => [staging, state, judged.type]),
      [
        ["yard", "failed", "limit"],
        ["yard", "passed", "pair"],
        ["yard", "unverified", "pair"],
      ],
    );
  });

  test("leaves a wish out, but not a field of it that nobody read", () => {
    assert.deepEqual(
      audit({ statements: [statement([MISSED], { wish: true })] }).items,
      [],
    );
    assert.equal(
      audit({
        statements: [statement([MET], { wish: true, unread: ["pace"] })],
      }).state,
      "unverified",
    );
  });

  test("tells an error that is a fault from one that leaves the answer open", () => {
    const fault = (kind: string): IAutoMovieCompilerFinding =>
      finding(kind, ["statements", 0], [], null, "A place", "It has none.", "Name one.");
    for (const [kind, state] of [
      ["reference", "failed"],
      ["missed", "failed"],
      ["undecided", "unverified"],
      ["uncalculated", "unverified"],
    ] as const) {
      const found: IAutoMovieStagingAudit = auditStagings([
        { success: false, value: null, errors: [fault(kind)] },
      ]);
      assert.deepEqual([found.state, found.items[0]!.staging], [state, null]);
    }
    assert.equal(
      auditStagings([
        { success: true, value: compilation({}), warnings: [fault("uncalculated")] },
      ]).state,
      "unverified",
    );
  });

  test("fails a jump that the compiler found in the body of a ball or of a door", () => {
    const jumps: readonly IAutoMovieCompilerFinding[] = ["the place of the root of ball", "the coordinate hinge of door"].map((what, body) =>
      finding("conflict", ["bodies", body], [], [1, 0, 0.25], "An event that explains the jump", `The value of ${what} jumps by 0.25 at 1 s.`, "Begin where it ends."));
    const found: IAutoMovieStagingAudit = auditStagings([{ success: false, value: compilation({}), errors: jumps }]);
    assert.equal(found.state, "failed");
    assert.deepEqual(
      found.items.map(({ staging, state, judged }) => [staging, state, judged.entry]),
      jumps.map((jump) => ["yard", "failed", jump]),
    );
  });

  test("judges all stagings of a film as one", () => {
    const held = { success: true, value: compilation({ statements: [statement([MET])] }) } as const;
    const slid = { success: true, value: compilation({ statements: [statement([MISSED])] }) } as const;
    const found: IAutoMovieStagingAudit = auditStagings([held, slid]);
    assert.equal(found.state, "failed");
    assert.deepEqual(found.items.map(({ state }) => state), ["passed", "failed"]);
  });

  test("counts stalled and exhausted repairs separately for an identical witness", () => {
    const round = {
      work: "clearance", bodies: ["cart", "horse"], interval: { start: 0.2, end: 0.4 },
      rounds: 2, termination: "stalled", remains: { value: -0.01, unit: "m" },
    } as const;
    const [first] = audit({ rounds: [round] }).items;
    assert.ok(first?.judged.type === "finding");
    assert.equal(first.judged.entry.termination, "stalled");
    const found = auditStagings([{
      success: true,
      value: compilation({ rounds: [{ ...round, termination: "exhausted" }, round, round] }),
      warnings: [first.judged.entry],
    }]);
    assert.equal(found.state, "unverified");
    assert.deepEqual(found.items.map(({ judged }) => {
      assert.ok(judged.type === "finding");
      return judged.entry.termination;
    }), ["stalled", "exhausted", "stalled"]);
  });

  test("deduplicates exhausted rounds strictly by structured witness without prose scraping", () => {
    const roundA: IAutoMovieStagingReportRound = {
      work: "meeting",
      bodies: ["horse", "cart"],
      interval: { start: 0.2, end: 0.4 },
      rounds: 4,
      remains: { value: 0.02, unit: "m" },
    };
    const roundB: IAutoMovieStagingReportRound = {
      work: "refinement",
      bodies: ["cart"],
      interval: { start: 0.5, end: 0.8 },
      rounds: 3,
      remains: { value: 0.05, unit: "m" },
    };
    const toldA = {
      termination: "exhausted",
      witness: { task: 'round:meeting:["horse","cart"]', measured: 0.02, unit: "m", interval: { start: 0.2, end: 0.4 } },
      reason: "The meeting rounds for horse, cart stopped after 4 rounds from 0.2 s to 0.4 s with 0.02 m remaining in the last attempt.",
    } as const;
    const toldB = {
      termination: "exhausted",
      witness: { task: 'round:refinement:["cart"]', measured: 0.05, unit: "m", interval: { start: 0.5, end: 0.8 } },
      reason: "The refinement rounds for cart stopped after 3 rounds from 0.5 s to 0.8 s with 0.05 m remaining in the last attempt.",
    } as const;

    // 1. A finding with structured termination + witness deduplicates one matching round without any prose tag.
    const structuredRoundA: IAutoMovieCompilerFinding = {
      ...finding(
        "undecided",
        ["bodies", 0],
        [],
        roundA.rounds,
        "All meeting rounds settled within the round limit",
        toldA.reason,
        "Give the meeting bodies more room or time so contact rounds settle.",
      ),
      severity: "warning",
      termination: toldA.termination,
      witness: toldA.witness,
    };
    // 2. Prose containing a legacy bracket tag WITHOUT structured termination/witness must NOT suppress roundB.
    const proseOnlyBracketTag: IAutoMovieCompilerFinding = {
      ...finding(
        "undecided",
        ["statements", 0],
        [],
        roundB.rounds,
        "A settled statement",
        "Unrelated note mentioning [round:refinement:cart:0.5:0.8:3:0.05:m].",
        "Inspect statement.",
      ),
      severity: "warning",
    };

    const found: IAutoMovieStagingAudit = auditStagings([
      {
        success: true,
        value: compilation({ rounds: [roundA, roundA, roundB] }),
        warnings: [structuredRoundA, proseOnlyBracketTag],
      },
    ]);
    assert.equal(found.state, "unverified");
    // Expected 4 items: structuredRoundA + proseOnlyBracketTag (from warnings),
    // plus synthesized second roundA (1-for-1 dedup) and synthesized roundB (prose tag ignored).
    assert.equal(found.items.length, 4);
    const synthesized: readonly IAutoMovieCompilerFinding[] = found.items.slice(2).map(({ judged }) => {
      assert.ok(judged.type === "finding");
      return judged.entry;
    });
    assert.deepEqual(
      synthesized.map(({ termination, witness, reason }) => ({ termination, witness, reason })),
      [toldA, toldB],
    );
    for (const entry of synthesized)
      assert.doesNotMatch(entry.reason, /\[round:/);
  });

  test("never passes a failed compilation with empty errors while keeping empty input passing", () => {
    assert.deepEqual(auditStagings([]), { type: "staging-audit", state: "passed", items: [] });
    const silentFail: IAutoMovieStagingAudit = auditStagings([
      { success: false, value: null, errors: [] },
    ]);
    assert.equal(silentFail.state, "failed");
    assert.equal(silentFail.items.length, 1);
    assert.equal(silentFail.items[0]!.judged.type, "finding");
  });
});

function audit(parts: Partial<IAutoMovieStagingReport>): IAutoMovieStagingAudit {
  return auditStagings([{ success: true, value: compilation(parts) }]);
}

function answer(outcome: IAutoMovieStagingOutcome): IAutoMovieStagingAnswer {
  return { interval: { start: 0, end: 1 }, part: null, outcome, worst: null };
}

function statement(
  outcomes: readonly IAutoMovieStagingOutcome[],
  rest: Partial<IAutoMovieStagingReportStatement> = {},
): IAutoMovieStagingReportStatement {
  return {
    statement: { path: ["stand"], passes: [] },
    answers: outcomes.map(answer),
    unread: [],
    assumed: [],
    removed: null,
    ...rest,
  };
}

/** A compilation whose motion nobody reads here. */
function compilation(
  parts: Partial<IAutoMovieStagingReport>,
): IAutoMovieStagingCompilation {
  return {
    motion: {} as IAutoMovieStagingCompilation["motion"],
    report: {
      type: "staging-report", staging: "yard", motion: "digest", asked: [],
      statements: [], corrections: null, limits: [], pairs: [], comfort: null,
      rounds: [], ...parts,
    },
  };
}

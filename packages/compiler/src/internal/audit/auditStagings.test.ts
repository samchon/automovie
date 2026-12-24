import type {
  IAutoMovieCompilerFinding,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingAudit,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingReport,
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
    location: { file: "scene.ts", line: 1, column: 1 },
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

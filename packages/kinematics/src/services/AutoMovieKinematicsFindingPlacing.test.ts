import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { AutoMovieKinematicsFindingPlacing } from "./AutoMovieKinematicsFindingPlacing";

describe("AutoMovieKinematicsFindingPlacing", (): void => {
  const start = { type: "instant", id: "start", at: { type: "second", second: 0 } } as const;
  const staging: IAutoMovieStaging = stageSixLegged([
    start,
    {
      type: "group",
      id: "outer",
      statements: [
        {
          type: "cycle",
          id: "loop",
          from: { type: "instant", id: "start" },
          until: { type: "passes", count: 2 },
          period: { prefers: 1 },
          members: [
            {
              phase: 0,
              statements: [
                { type: "instant", id: "tick" },
              ],
            },
          ],
        },
      ],
    },
  ]);

  test("write builds a staging finding, read gathers errors and warnings, and distinct keeps first order", (): void => {
    const first = AutoMovieKinematicsFindingPlacing.write({
      kind: "range",
      segments: ["statements", 0],
      value: -1,
      expected: "A value above 0",
      reason: "Negative value.",
      fix: "Raise it above 0.",
    });
    const warn = AutoMovieKinematicsFindingPlacing.write({
      kind: "missing",
      severity: "warning",
      segments: ["statements", 1],
      value: null,
      expected: "A number",
      reason: "No number stated.",
      fix: "State a number.",
    });
    assert.equal(first.producer, "AutoMovieKinematicsFindingPlacing.write");
    assert.equal(first.severity, "error");
    assert.equal(warn.severity, "warning");

    const ok: IAutoMovieStagingResult<number, number> = { success: true, value: 1, warnings: [warn] };
    const fail: IAutoMovieStagingResult<number, number> = { success: false, value: 0, errors: [first], warnings: [warn] };
    assert.deepEqual(AutoMovieKinematicsFindingPlacing.read(ok), [warn]);
    const clean = AutoMovieKinematicsFindingPlacing.read({ success: true, value: 0 });
    assert.ok(Object.isFrozen(clean));
    assert.equal(AutoMovieKinematicsFindingPlacing.read({ success: true, value: 1 }), clean);
    assert.deepEqual(AutoMovieKinematicsFindingPlacing.read(fail), [first, warn]);
    assert.deepEqual(AutoMovieKinematicsFindingPlacing.distinct([warn, first, warn, first]), [warn, first]);
  });

  test("locateStatement and locate map resolved statement indices back to nested declaration paths", (): void => {
    const resolved: IAutoMovieResolvedStaging = acceptStaged(readStaged(staging));
    const tickIndex: number = resolved.statements.findIndex(({ address }) => address.path.at(-1) === "tick");
    assert.ok(tickIndex >= 0);
    const tick = resolved.statements[tickIndex]!;
    const expectedPath = ["statements", 1, "statements", 0, "members", 0, "statements", 0];
    assert.deepEqual(
      AutoMovieKinematicsFindingPlacing.locateStatement(staging.statements, tick.address),
      expectedPath,
    );

    for (const pass of [0, 1])
      assert.deepEqual(AutoMovieKinematicsFindingPlacing.locateStatement([{
        type: "choice", id: "branch", at: { type: "instant", id: "start" },
        groups: ["left", "right"].map((id) => ({ id, statements: staging.statements })),
      }], { path: ["branch", "right", ...tick.address.path], passes: [pass] }),
      ["statements", 0, "groups", 1, ...expectedPath]);
    const err = AutoMovieKinematicsFindingPlacing.write({
      kind: "conflict",
      segments: ["statements", tickIndex, "bounds"],
      value: "tick",
      expected: "Non-conflicting bounds",
      reason: "Bounds conflict.",
      fix: "Widen a bound.",
    });
    const warn = AutoMovieKinematicsFindingPlacing.write({
      kind: "missing",
      severity: "warning",
      segments: ["statements", tickIndex],
      value: null,
      expected: "A value",
      reason: "Assumed value.",
      fix: "State it.",
    });
    let lookups = 0;
    const statements = resolved.statements.map((one, i) => i === tickIndex
      ? { ...one, get address() { ++lookups; return one.address; } }
      : one);
    const located = AutoMovieKinematicsFindingPlacing.locate(resolved, statements, {
      success: false,
      value: null,
      errors: [err],
      warnings: [warn],
    });
    assert.equal(located.success, false);
    assert.equal(lookups, 1);
    assert.deepEqual(located.errors[0]?.segments, [...expectedPath, "bounds"]);
    assert.deepEqual(located.warnings?.[0]?.segments, expectedPath);
  });
});

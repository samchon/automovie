import type {
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedViolation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ISpanWork } from "./ISpanWork";
import { planSpans } from "./planSpans";

describe("Choosing the next solves of one step", (): void => {
  test("the first spans and one that touches none are no growth", (): void => {
    const first = planSpans([], [spanAt(0, 1, 0)], checkedAt(0.4), false, IDS);
    assert.deepEqual([first.works?.length, first.grown, first.ended], [1, false, []]);
    const known: ISpanWork = solvedOf(spanAt(0, 1));
    const second = planSpans([known], [spanAt(2, 3, 0)], checkedAt(2.4), false, IDS);
    assert.equal(second.works?.[0], known);
    assert.deepEqual([second.works?.length, second.grown], [2, false]);
  });

  test("a span that makes an older one larger grows and is solved again as a whole", (): void => {
    const plan = planSpans([solvedOf(spanAt(0, 1))], [spanAt(0.5, 2, 0)], checkedAt(1.4), true, IDS);
    assert.equal(plan.grown, true);
    assert.deepEqual(plan.works?.map(({ span }) => span.interval), [{ start: 0, end: 2 }]);
    assert.deepEqual([plan.works?.[0]!.knots, plan.works?.[0]!.halved, plan.works?.[0]!.under], [[], [], null]);
  });

  test("when no growth is left it is told, and other spans are still halved", (): void => {
    const known: ISpanWork = solvedOf(spanAt(0, 1));
    const other: ISpanWork = solvedOf(spanAt(4, 5));
    const spans: readonly IAutoMovieResolvedSpan[] = [spanAt(0.5, 2, 0), spanAt(4, 5, 1)];
    const plan = planSpans([known, other], spans, checkedAt(1.4, 4.4), false, IDS);
    assert.equal(plan.grown, false);
    assert.equal(plan.works?.[0], known);
    // The new second stands where most is missed.
    assert.deepEqual(plan.works?.[1]!.between, [4.4]);
    assert.deepEqual(plan.ended, [
      { work: "refinement", bodies: ["a"], interval: { start: 0.5, end: 2 }, rounds: 2, remains: { value: 1, unit: "m" } },
    ]);
  });

  test("one inside a span that an earlier round has found begins as that one", (): void => {
    const larger: IAutoMovieResolvedSpan = { ...spanAt(0, 3), seconds: Float64Array.of(0, 2, 3) };
    const plan = planSpans([], [spanAt(1, 2, 0)], checkedAt(1.4), false, IDS, [larger, spanAt(5, 6)]);
    assert.deepEqual([plan.works?.length, plan.grown, plan.ended], [1, false, []]);
    const { interval, seconds, violations } = plan.works![0]!.span;
    assert.deepEqual([interval, Array.from(seconds), violations.length], [{ start: 0, end: 3 }, [0, 1, 2, 3], 0]);
  });

  test("a miss at a solved second ends the work without a word about rounds", (): void => {
    const plan = planSpans([solvedOf(spanAt(0, 1))], [spanAt(0, 1, 0)], checkedAt(1), true, IDS);
    assert.deepEqual(plan, { works: null, grown: false, ended: [] });
  });
});

const IDS: readonly string[] = ["a"];

function spanAt(start: number, end: number, ...violations: readonly number[]): IAutoMovieResolvedSpan {
  return {
    interval: { start, end },
    violated: { start, end },
    violations: Int32Array.from(violations),
    statements: Int32Array.of(0),
    worst: start,
    seconds: Float64Array.of(start, end),
    price: 1,
    unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
  };
}

function solvedOf(span: IAutoMovieResolvedSpan): ISpanWork {
  return {
    span,
    between: [],
    knots: Array.from(span.seconds, (second) => ({ second, pose: { bodies: [] }, asked: [], parts: [] })),
    corrections: [],
    swings: [],
    findings: [],
    halved: [],
    under: [],
  };
}

function checkedAt(...worst: readonly number[]): AutoMovieKinematicsBaseChecking.IChecked {
  return {
    violations: worst.map(
      (second): IAutoMovieResolvedViolation => ({
        of: { type: "statement", statement: { path: ["goals", "0"], passes: [] } },
        statement: 0,
        bodies: Int32Array.of(0),
        interval: { start: second, end: second },
        worst: second,
        remains: { value: 1, unit: "m" },
      }),
    ),
    holds: [],
    untested: [],
    spans: [],
    answers: { requirements: [], supports: [], clearances: [] },
  };
}

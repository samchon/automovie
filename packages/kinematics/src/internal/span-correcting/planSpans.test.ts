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

  test("a worst second that nothing states gives way to a newer one, but not across a stated second", (): void => {
    const missing = (start: number, worst: number, end: number, ...violations: readonly number[]): IAutoMovieResolvedSpan =>
      ({ ...spanAt(start, end, ...violations), worst, seconds: Float64Array.of(worst) });
    const known: ISpanWork = solvedOf(missing(1.19, 1.199, 1.21));
    const secondsOf = (works: readonly ISpanWork[], targets: readonly { second: number; statements: readonly number[] }[]) =>
      planSpans(works, [missing(1, 1.206, 2, 0)], checkedAt(1.206), true, IDS, [], targets).works?.map(({ span }) => [...span.seconds]);
    assert.deepEqual(secondsOf([known], []), [[1.206]]);
    assert.deepEqual(secondsOf([known], [{ second: 1.199, statements: [0] }]), [[1.199, 1.206]]);
    assert.deepEqual(secondsOf([known, solvedOf({ ...spanAt(1.2, 1.2), seconds: Float64Array.of(1.2, 1.25) })], []), [[1.199, 1.2, 1.206, 1.25]]);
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

  // A later check can reach a hold that used to lie outside the missed
  // interval. Its exact ends are independent of the worst point between them.
  for (const mayGrow of [false, true])
    for (const reverse of [false, true])
      test(`a newly affected hold keeps both boundaries inside a known span (growth ${mayGrow}, reversed ${reverse})`, (): void => {
        const known = solvedOf(spanAt(0, 1));
        const [start, worst, end] = reverse ? [0.02, 0.04, 0.08] as const : [0.92, 0.96, 0.98] as const;
        const found: IAutoMovieResolvedSpan = {
          ...spanAt(0, 1, 0), violated: { start, end }, worst, seconds: Float64Array.of(start, end),
        };
        const checked = checkedAt(worst);
        const plan = planSpans([known], [found], {
          ...checked,
          violations: checked.violations.map((one) => ({ ...one, interval: { start, end } })),
        }, mayGrow, IDS);
        assert.equal(plan.grown, false);
        assert.deepEqual(plan.ended, []);
        const next = plan.works?.[0];
        assert.ok(next);
        const seconds = [...next.span.seconds, ...next.between];
        for (const edge of [0, start, end, 1])
          assert.equal(seconds.filter((second) => second === edge).length, 1, JSON.stringify({ seconds, edge }));
      });

  for (const kind of ["moving worst", "target", "already solved", "other statement"] as const)
    test(`a single worst second inside a known correction (${kind})`, (): void => {
      const worst = 0.98;
      const known = solvedOf({
        ...spanAt(0, 1), seconds: Float64Array.from(kind === "already solved" ? [0, worst, 1] : [0, 1]),
      });
      const found = { ...spanAt(0, 1, 0), worst, seconds: Float64Array.of(worst), violated: { start: worst, end: worst } };
      const targets = kind === "moving worst" ? [] : [{ second: worst, statements: [kind === "other statement" ? 1 : 0] }];
      const plan = planSpans([known], [found], checkedAt(worst), false, IDS, [], targets);
      assert.equal(plan.grown, false);
      if (kind === "already solved") {
        assert.equal(plan.works, null);
        return;
      }
      const next = plan.works?.[0];
      assert.ok(next);
      if (kind === "target") {
        assert.deepEqual([...next.span.seconds], [0, worst, 1]);
        assert.deepEqual(next.halved, []);
      } else {
        assert.deepEqual([...next.span.seconds], [0, 1]);
        assert.deepEqual(next.between, [0.75]);
      }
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
    untested: [],
    spans: [],
    answers: { requirements: [], supports: [], clearances: [] },
  };
}

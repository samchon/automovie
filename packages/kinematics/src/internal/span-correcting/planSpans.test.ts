import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
  IAutoMovieResolvedViolation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { foldMotion } from "../least-work/foldMotion";
import { watchHost } from "../test/watchHost";
import type { ISpanWork } from "./ISpanWork";
import { planSpans } from "./planSpans";
import { uniteSpans } from "./uniteSpans";

describe("Choosing the next solves of one step", (): void => {
  test("a speed limit proved unreachable by an earlier span is not widened again", () => {
    const older = { ...solvedOf(spanAt(0, 1)), unreachable: [{ start: 0, end: 2, body: 0, part: "joint" }] };
    const limit = (ambiguous: boolean): AutoMovieKinematicsBaseChecking.IChecked => {
      const base = checkedAt(1.5);
      return {
        ...base,
        violations: [{
          ...base.violations[0]!,
          of: {
            type: "limit", field: "speed", body: "a", part: "joint",
            limit: { value: 10, unit: "deg" },
            ...(ambiguous && { ambiguous: true }),
          },
        }],
      };
    };
    const span = spanAt(1, 2, 0);
    const refused = planSpans([older], [span], limit(false), true, IDS);
    assert.equal(refused.grown, false);
    assert.ok(refused.works === null || refused.works.length === 1);
    assert.equal(refused.ended.length, 1);
    assert.equal(refused.ended[0]!.work, "refinement");
    const ambiguous = { ...older, unreachable: [{ ...older.unreachable[0]!, ambiguous: true }] };
    const grown = planSpans([ambiguous], [span], limit(true), true, IDS);
    assert.equal(grown.grown, true);
    assert.equal(grown.works?.length, 1);
    assert.deepEqual(grown.ended, []);
  });

  test("a new mandatory boundary replaces a previously rejected contact split", () => {
    const prior = { ...solvedOf(spanAt(0, 1)), between: [0.5], unjoined: [0.5] };
    const next = planSpans([prior], [{ ...spanAt(0, 1, 0), seconds: Float64Array.of(0, 0.5, 1) }],
      checkedAt(0.5), true, IDS);
    assert.ok(next.works && next.works.length === 1);
    const work = next.works[0]!;
    assert.deepEqual([...work.span.seconds], [0, 0.5, 1]);
    assert.deepEqual(work.between, []);
    assert.equal(work.unjoined, undefined);
    assert.equal(work.under, null);
    assert.deepEqual(next.ended, []);
  });

  test("one correction accumulates each reported index once in first-seen order", () => {
    for (const count of [32, 64]) {
      const known = solvedOf(spanAt(0, 1));
      const indices = Array.from({ length: count }, (_, i) => 2 * count - 1 - i);
      const spans = indices.map((index) => spanAt(0, 1, index, index));
      const checked = checkedAt(...Array.from({ length: 2 * count }, (_, i) =>
        (i + 1) / (2 * count + 1)));
      const seen: number[] = [];
      // Only violation indices use this range. Rebuilding a set from its
      // predecessors visits every earlier index once per later span.
      const { calls } = watchHost(Set.prototype, "add", () =>
        planSpans([known], spans, checked, true, IDS, [], [], undefined, (_statement, _gap, worst) => {
          seen.push(worst);
          return [];
        }));
      const visits = calls.map(([index]) => index).filter((index) =>
        typeof index === "number" && index >= count && index < 2 * count);
      assert.deepEqual(visits, indices.flatMap((index) => [index, index]));
      assert.deepEqual(seen, indices.map((index) => checked.violations[index]!.worst));
      assert.deepEqual(known.between, []);
    }
  });

  test("a new axis on a longer correction can reach a second older correction", (): void => {
    const span = (start: number, end: number, ...axes: number[]) => ({
      ...spanAt(start, end),
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.from(axes) }],
    });
    const a = span(0, 1, 0, 1);
    const b = { ...span(1, 2, 1), statements: Int32Array.of(2), violations: Int32Array.of(0) };
    const c = { ...span(1.5, 2, 0), statements: Int32Array.of(1), violations: Int32Array.of(1) };
    const apart = solvedOf(span(1, 2, 2));
    const later = solvedOf(span(2 + 2 * Number.EPSILON, 3, 0));
    for (const older of [[a, c], [c, a]]) {
      const plan = planSpans([...older.map(solvedOf), apart, later], [b], checkedAt(1), true, IDS);
      assert.equal(plan.grown, true);
      assert.equal(plan.works?.length, 3);
      assert.equal(plan.works![1], apart);
      assert.equal(plan.works![2], later);
      const { span: joined, knots } = plan.works![0]!;
      assert.deepEqual(knots, []);
      assert.deepEqual(joined.interval, { start: 0, end: 2 });
      assert.deepEqual(joined.unknowns, a.unknowns);
      assert.deepEqual([...joined.seconds], [0, 1, 1.5, 2]);
      assert.deepEqual([...joined.statements], [0, 1, 2]);
      assert.equal(joined.worst, b.worst);
      assert.deepEqual([...uniteSpans([b, ...older])[0]!.violations], [0, 1]);
      assert.equal(uniteSpans([a, c]).length, 2);
      assert.equal(uniteSpans([b, c]).length, 2);
      const base: IAutoMovieResolvedPieces = {
        interval: { start: 0, end: 3 }, body: 0, holder: -1,
        place: null, attitude: null, coordinates: [null, null, null], still: Float64Array.of(0, 0, 0),
      };
      const correction = ({ interval, unknowns }: IAutoMovieResolvedSpan): IAutoMovieResolvedPieces => ({
        ...base, interval,
        coordinates: base.coordinates.map((_, axis) => unknowns[0]!.coordinates.includes(axis) ? {
          kind: "scalar", width: 1, times: Float64Array.of(interval.start, interval.end),
          coefficients: Float64Array.of(0, 1, 0, 0),
        } : null),
      });
      const fold = (spans: readonly IAutoMovieResolvedSpan[]) =>
        foldMotion({
          pieces: [base],
          corrections: spans.map(correction),
          demand: null,
          tolerance: { distance: 1e-6, angle: 1e-6, time: 1e-6 },
        });
      assert.equal(fold([joined, c]).success, false);
      const folded = fold(plan.works!.map(({ span }) => span));
      assert.ok(folded.success);
      const value = new Float64Array(1);
      for (const [axis, curve] of folded.value[0]!.coordinates.entries()) {
        assert.ok(curve);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, 1.75, "right", value);
        assert.equal(value[0], axis === 2 ? 0.75 : 1.75);
      }
    }
  });

  test("seconds of two spans that name one instant are one solve, and a second that is already solved is not asked beside itself", (): void => {
    // 0.1 * 3.5 rounds to one step below 0.35.
    const below: number = 0.35 - Number.EPSILON / 4;
    const at = (...seconds: readonly number[]): IAutoMovieResolvedSpan => ({ ...spanAt(0, 1, 0), seconds: Float64Array.from(seconds) });
    const secondsOf = (...spans: readonly IAutoMovieResolvedSpan[]): readonly number[] => [...uniteSpans(spans)[0]!.seconds];
    assert.deepEqual(secondsOf(at(0, 0.35, 1), at(below, 1)), [0, 0.35, 1]);
    assert.deepEqual(secondsOf(at(0, 0.35, 1), at(0.349, 1)), [0, 0.349, 0.35, 1]);

    const known: ISpanWork = solvedOf(at(0, 0.35, 1));
    const plan = (...seconds: readonly number[]) => planSpans([known], [at(...seconds)], checkedAt(0.35), true, IDS);
    assert.equal(plan(0, below, 1).works, null);
    assert.deepEqual([...plan(0, 0.349, 1).works![0]!.span.seconds], [0, 0.349, 0.35, 1]);
  });

  test("a newly required boundary drops generated interior seconds within time tolerance while keeping declared discontinuities distinct", (): void => {
    const baseSpan: IAutoMovieResolvedSpan = spanAt(0, 1);
    const known: ISpanWork = {
      ...solvedOf(baseSpan),
      between: [0.25, 0.502],
      knots: [0, 0.25, 0.502, 1].map((second) => ({ second, pose: { bodies: [] }, asked: [], parts: [] })),
    };
    const found: IAutoMovieResolvedSpan = {
      ...spanAt(0, 1, 0),
      seconds: Float64Array.of(0.5, 0.501),
    };
    const targets = [
      { second: 0.5, statements: [0] },
      { second: 0.501, statements: [0] },
    ];
    const pruned = planSpans(
      [known],
      [found],
      checkedAt(0.5),
      true,
      IDS,
      [],
      targets,
      { distance: 0.001, angle: 1, time: 0.01 },
    );
    assert.ok(pruned.works);
    assert.deepEqual([...pruned.works[0]!.span.seconds], [0, 0.5, 0.501, 1]);
    assert.deepEqual(pruned.works[0]!.between, [0.25]);
    // Positive control: under a finer time tolerance the generated second stays.
    const kept = planSpans(
      [known],
      [found],
      checkedAt(0.5),
      true,
      IDS,
      [],
      targets,
      { distance: 0.001, angle: 1, time: 0.0001 },
    );
    assert.ok(kept.works);
    assert.deepEqual([...kept.works[0]!.span.seconds], [0, 0.5, 0.501, 1]);
    assert.deepEqual(kept.works[0]!.between, [0.25, 0.502]);
  });

  test("each known span is divided by the least time that its own freedoms tell apart", (): void => {
    const known: ISpanWork = solvedOf(spanAt(0, 1));
    const plan = (apart: number) => planSpans([known], [spanAt(0, 1, 0)], checkedAt(0.1), true, IDS, [], [], undefined, undefined, undefined,
      (span) => (span === known.span ? apart : assert.fail("another span")));
    assert.deepEqual(plan(0).works![0]!.between, [0.25]);
    assert.deepEqual(plan(0.4).works![0]!.between, [0.4]);
    const none = plan(0.6);
    assert.deepEqual([none.works, none.ended.length], [null, 1]);
  });

  test("independent spans need only one reading of each list of unknowns", (): void => {
    for (const size of [32, 64]) {
      let reads = 0;
      const spans = Array.from({ length: size }, (_, body) => ({
        ...spanAt(0, 1),
        get unknowns() {
          ++reads;
          return [{ body, root: true, coordinates: Int32Array.of(0) }];
        },
      }));
      const result = uniteSpans(spans);
      assert.equal(reads, size);
      assert.equal(result.length, size);
      result.forEach((one, i) => assert.equal(one, spans[i]));
    }
  });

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

  test("a span that grows keeps the solved second of the older one, whether something states it or not", (): void => {
    const missing = (start: number, worst: number, end: number, ...violations: readonly number[]): IAutoMovieResolvedSpan =>
      ({ ...spanAt(start, end, ...violations), worst, seconds: Float64Array.of(worst) });
    const known: ISpanWork = solvedOf(missing(1.19, 1.199, 1.21));
    const secondsOf = (works: readonly ISpanWork[], targets: readonly { second: number; statements: readonly number[] }[]) =>
      planSpans(works, [missing(1, 1.206, 2, 0)], checkedAt(1.206), true, IDS, [], targets).works?.map(({ span }) => [...span.seconds]);
    assert.deepEqual(secondsOf([known], []), [[1.199, 1.206]]);
    assert.deepEqual(secondsOf([known], [{ second: 1.199, statements: [0] }]), [[1.199, 1.206]]);
  });

  test("a united span remembers the worst seconds that its members had, apart from its own", (): void => {
    const missing = (start: number, worst: number, end: number, ...violations: readonly number[]): IAutoMovieResolvedSpan =>
      ({ ...spanAt(start, end, ...violations), worst, seconds: Float64Array.of(worst) });
    const known: ISpanWork = { ...solvedOf(missing(1.19, 1.199, 1.21)), spared: [1.195] };
    const plan = planSpans([known], [missing(1, 1.206, 2, 0)], checkedAt(1.206), true, IDS);
    assert.deepEqual([...plan.works![0]!.span.seconds], [1.199, 1.206]);
    // The older spared second is no longer one of the seconds, and the newest worst one is solved in any case.
    assert.deepEqual(plan.works![0]!.spared, [1.199]);
    assert.equal(planSpans([], [spanAt(0, 1, 0)], checkedAt(0.4), false, IDS).works![0]!.spared, undefined);
  });

  test("a miss at a second that the last solve left out asks for its pose", (): void => {
    const solved: ISpanWork = solvedOf({ ...spanAt(0, 1), seconds: Float64Array.of(0, 0.4, 1) });
    const found = { ...spanAt(0, 1, 0), worst: 0.4, seconds: Float64Array.of(0, 0.4, 1) };
    assert.equal(planSpans([solved], [found], checkedAt(0.4), false, IDS).works, null);
    const left: ISpanWork = { ...solved, knots: [solved.knots[0]!, solved.knots[2]!], spared: [0.4], omitted: [0.4] };
    const plan = planSpans([left], [found], checkedAt(0.4), false, IDS, [], [{ second: 0.4, statements: [0] }]);
    assert.deepEqual([plan.works![0]!.spared, plan.works![0]!.omitted], [[], []]);
  });

  test("a wider fade leaves a covered miss eligible for subdivision after growth ends", () => {
    const known = solvedOf(spanAt(0, 1));
    const found = {
      ...spanAt(0, 1.1, 0), worst: 0.4, violated: { start: 0.3, end: 0.6 }, seconds: Float64Array.of(0.4),
    };
    const plan = planSpans([known], [found], checkedAt(0.4), false, IDS);
    assert.equal(plan.grown, false);
    assert.deepEqual(plan.ended, []);
    assert.equal(plan.works?.[0]!.span, known.span);
    assert.deepEqual(plan.works?.[0]!.between, [0.4]);
    for (const wider of [
      { ...found, seconds: Float64Array.of(0.4, 1.05) },
      { ...found, violated: { start: 0.3, end: 1.05 } },
      { ...found, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }] },
      { ...found, statements: Int32Array.of(0, 1) },
    ]) {
      const blocked = planSpans([known], [wider], checkedAt(0.4), false, IDS);
      assert.equal(blocked.works, null);
      assert.equal(blocked.ended.length, 1);
    }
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

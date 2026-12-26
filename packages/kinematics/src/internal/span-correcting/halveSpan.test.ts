import type {
  IAutoMovieResolvedViolation,
  IAutoMovieStagingOutcome,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { halveSpan } from "./halveSpan";

/** The error of a cubic over a time, which falls with the fourth power of its length. */
const cubicMiss = (start: number, end: number): number => {
  const square: number = (end - start) * (end - start);
  return square * square;
};

describe("Dividing the time between solved seconds", (): void => {
  test("only a joint restriction changes the reference of later splits", (): void => {
    const work = spanOf([0, 1]);
    const miss = missOf(0, 1, 1);
    for (const field of ["range", "swing", "border", "clearance", "support", "speed", "acceleration"]) {
      const first = halveSpan(work, [{
        ...miss, statement: -1,
        of: { type: "limit", body: "b", part: "j", field, limit: { value: 1, unit: "share" } },
      }], IDS).work;
      const later = halveSpan({
        ...first, knots: [0, 0.5, 1].map((second) => knotAt(second)),
      }, [{ ...miss, worst: 0.25 }], IDS).work;
      assert.equal(later.between.includes(0.25), true);
      assert.equal(later.jointLimited === true, ["range", "swing", "border"].includes(field), field);
    }
  });

  test("a miss that falls with its time needs few solves and leaves nothing to tell", (): void => {
    // The error of a cubic falls with the fourth power, to 1/4096 after three halvings.
    const { solves, ended } = refine(spanOf([0, 1]), cubicMiss);
    assert.equal(solves, 1 + 2 + 4);
    assert.deepEqual(ended, []);
  });

  test("a miss that no solve makes smaller ends after three halvings, and all of it is told", (): void => {
    for (const size of [1, Infinity]) {
      const { solves, ended } = refine(spanOf([0, 1]), () => size);
      // Nine solved moments with both first seconds.
      assert.equal(solves, 1 + 2 + 4);
      assert.equal(ended.length, 1 + solves);
      assert.deepEqual([ended[0]!.work, ended[0]!.bodies, ended[0]!.rounds], ["refinement", ["b"], 3]);
      assert.deepEqual(ended[0]!.remains, { value: size, unit: "m" });
    }
  });

  test("each time between two first seconds has its own halvings", (): void => {
    assert.equal(refine(spanOf([0, 1, 3]), () => 1).solves, 2 * (1 + 2 + 4));
  });

  test("a jump between two poses is told once, and what lies beside it is mended", (): void => {
    // The jump at 0.3 keeps its size in every part, and the most is missed in the middle of it.
    const { solves, ended } = refine(spanOf([0, 1]), (start, end) => (start < 0.3 && 0.3 < end ? 1 : cubicMiss(start, end)));
    assert.equal(ended.length, 1);
    assert.deepEqual(ended[0]!.interval, { start: 0.25, end: 0.375 });
    assert.ok(solves <= 7);
  });

  test("a narrow miss is solved where it lies", (): void => {
    const narrow = (at: number): ReturnType<typeof refine> =>
      refine(spanOf([0, 1]), (start, end) => (start < at && at < end ? 1 : 0), () => at);
    assert.deepEqual([narrow(0.3).solves, narrow(0.3).ended], [1, []]);
    // Near a solved second the times beside it are quartered, and what is left behind three of them is told.
    assert.deepEqual([narrow(0.1).solves, narrow(0.1).ended], [2, []]);
    assert.deepEqual([narrow(0.01).solves, narrow(0.01).ended.length], [3, 1]);
  });

  test("a time in which something bends is divided at the bend, and that is none of the three halvings", (): void => {
    const bends = [{ second: 0.3, rate: 0, acceleration: 1000 }, { second: 0.45, rate: 1000, acceleration: 0 }];
    // A cubic follows each side of a bend, and none follows across it.
    const missed = (start: number, end: number): number =>
      bends.some(({ second }) => start < second && second < end) ? 1 : cubicMiss(start, end);
    const plain: ISpanWork = spanOf([0, 1]);
    const bent: ISpanWork = { ...plain, span: { ...plain.span, bends } };
    const met = refine(bent, missed);
    assert.deepEqual(met.ended, []);
    assert.ok(bends.every(({ second }) => met.seconds.includes(second)));
    // Without them both bends stay between solved seconds and are told.
    assert.equal(refine(plain, missed).ended.length, 2);
    // Nothing ends sooner or later where no solve helps: three halvings in each of three times.
    assert.equal(refine(bent, () => 1).solves, 2 + 3 * (1 + 2 + 4));
  });

  test("a bend that a cubic can follow, that is solved or that lies beside a solved second divides nothing", (): void => {
    const plain: ISpanWork = spanOf([0, 1]);
    const chosen = (second: number, acceleration: number): readonly number[] =>
      halveSpan({ ...plain, span: { ...plain.span, bends: [{ second, rate: 0, acceleration }] } }, [missOf(0, 1, 1)], IDS).work.between;
    assert.deepEqual(chosen(0.3, 63), [0.3]);
    assert.deepEqual(chosen(0.3, 61), [0.5]);
    for (const second of [0, 0.01, 0.99, 1, 2]) assert.deepEqual(chosen(second, 1000), [0.5]);
    // Once the time beside it is short enough, it has its room.
    assert.deepEqual(halveSpan({
      ...plain, knots: [0, 0.04, 1].map((second) => knotAt(second)),
      span: { ...plain.span, bends: [{ second: 0.01, rate: 1000, acceleration: 0 }] },
    }, [missOf(0, 0.04, 1)], IDS).work.between, [0.01]);
  });

  test("several misses in one time get one second at a check", (): void => {
    const other: IAutoMovieResolvedViolation = { ...missOf(0, 1, 1), statement: 4, worst: 0.7 };
    assert.deepEqual(halveSpan(spanOf([0, 1]), [missOf(0, 1, 1), other], IDS).work.between, [0.5]);
  });

  test("a miss between two seconds goes on where only one of them could not be met", (): void => {
    const work = (left: IAutoMovieStagingOutcome, right: IAutoMovieStagingOutcome): ISpanWork => ({
      ...spanOf([0, 1]),
      knots: [knotAt(0, left), knotAt(1, right)],
    });
    const violation: IAutoMovieResolvedViolation = missOf(0, 1, 1);
    assert.deepEqual(halveSpan(work(NEAREST, MET), [violation], IDS).work.between, [0.5]);
    const both: ISpanWork = work(NEAREST, NEAREST);
    assert.equal(halveSpan(both, [violation], IDS).work, both);
  });

  test("a balance that a copy misses is solved, and one that no solve could place is not", (): void => {
    const unborne: IAutoMovieResolvedViolation = {
      ...missOf(0, 1, 1), statement: -1, of: { type: "limit", body: "b", part: "mass", field: "support", limit: { value: 0, unit: "m" } },
    };
    const work: ISpanWork = spanOf([0, 1]);
    assert.equal(halveSpan(work, [unborne], IDS).work, work);
    assert.deepEqual(halveSpan({ ...work, copied: true }, [unborne], IDS).work.between, [0.5]);
  });

  test("a miss at a solved second and a speed that no way between the poses keeps add nothing", (): void => {
    const work: ISpanWork = spanOf([0, 0.5, 1]);
    const answer = halveSpan(work, [{ ...missOf(0, 1, 1), worst: 0.5 }, rateOf("speed", 0, 0.5, 0.25, 1)], IDS);
    assert.equal(answer.work, work);
    assert.deepEqual(answer.ended, []);
  });

  test("a support miss at a knot refines the cubic on the affected side", (): void => {
    const work: ISpanWork = {
      ...spanOf([0, 1, 3]),
      knots: [0, 1, 3].map((second) => knotAt(second, MET, true)),
    };
    const between = (start: number, end: number, worst: number): readonly number[] =>
      halveSpan(work, [{
        ...missOf(start, end, 1), worst, statement: -1,
        of: { type: "limit", body: "b", part: "mass", field: "support", limit: { value: 0, unit: "m" } },
      }], IDS).work.between;
    assert.deepEqual(between(0, 0.1, 0), [0.25]);
    assert.deepEqual(between(2.9, 3, 3), [2.5]);
    assert.deepEqual(between(0.9, 1, 1), [0.75]);
    assert.deepEqual(between(1, 1.1, 1), [1.5]);
    assert.deepEqual(between(1, 1, 1), []);
  });

  test("a rate that only the cubic passes gets a second, also where it is greatest at a solved one", (): void => {
    const work: ISpanWork = spanOf([0, 1, 3]);
    const between = (...one: Parameters<typeof rateOf>): readonly number[] => halveSpan(work, [rateOf(...one)], IDS).work.between;
    assert.deepEqual(between("speed", 0.25, 0.75, 0.5, 0), [0.5]);
    assert.deepEqual(between("acceleration", 0, 0.25, 0, 0), [0.25]);
    assert.deepEqual(between("acceleration", 2.5, 3, 3, 0), [2.5]);
    // On both sides of a solved second the longer time is divided first.
    assert.deepEqual(between("acceleration", 0.75, 1.25, 1, 0), [1.5]);
    assert.deepEqual(between("acceleration", 0.75, 1, 1, 0), [0.75]);
    assert.deepEqual(between("acceleration", 1, 1, 1, 0), []);
  });

  test("an interior miss chooses the split ahead of a boundary rate limit in the same time", (): void => {
    const work: ISpanWork = spanOf([0, 1]);
    const boundary: AutoMovieKinematicsBaseChecking.IViolation = rateOf("acceleration", 0, 0.25, 0, 0);
    const interior: IAutoMovieResolvedViolation = { ...missOf(0, 1, 1), worst: 0.5 };
    assert.deepEqual(halveSpan(work, [boundary, interior], IDS).work.between, [0.5]);
    assert.deepEqual(halveSpan(work, [interior, boundary], IDS).work.between, [0.5]);
  });
});

const IDS: readonly string[] = ["a", "b"];
const MET: IAutoMovieStagingOutcome = { type: "met", remains: { value: 0, unit: "m" }, by: "proof" };
const NEAREST: IAutoMovieStagingOutcome = { type: "nearest", remains: { value: 1, unit: "m" }, against: [] };

/** Halve until nothing is added, with a miss that follows from each time between two seconds. */
function refine(
  start: ISpanWork,
  missed: (start: number, end: number) => number,
  worst: (start: number, end: number) => number = (start, end) => (start + end) / 2,
): { readonly solves: number; readonly seconds: readonly number[]; readonly ended: ReturnType<typeof halveSpan>["ended"] } {
  let work: ISpanWork = start;
  for (;;) {
    const { knots } = work;
    const violations: readonly IAutoMovieResolvedViolation[] = knots.slice(1).flatMap(({ second }, index) => {
      const amount: number = missed(knots[index]!.second, second);
      const from: number = knots[index]!.second;
      return amount > 0.001 ? [{ ...missOf(from, second, amount), worst: worst(from, second) }] : [];
    });
    const next: ReturnType<typeof halveSpan> = halveSpan(work, violations, IDS);
    if (next.work === work) return { solves: work.between.length, seconds: work.between, ended: next.ended };
    work = {
      ...next.work,
      knots: [...work.span.seconds, ...next.work.between].sort((a, b) => a - b).map((second) => knotAt(second)),
    };
  }
}

function missOf(start: number, end: number, value: number): IAutoMovieResolvedViolation {
  return {
    of: { type: "statement", statement: { path: ["goals", "0"], passes: [] } },
    statement: 3,
    bodies: Int32Array.of(1),
    interval: { start, end },
    worst: (start + end) / 2,
    remains: { value, unit: "m" },
  };
}

/** A joint whose speed or acceleration passes its limit by 1, of which every way passes `certain`. */
function rateOf(field: "speed" | "acceleration", start: number, end: number, worst: number, certain: number): AutoMovieKinematicsBaseChecking.IViolation {
  return {
    ...missOf(start, end, 1), worst, certain, statement: -1,
    of: { type: "limit", body: "b", part: "j", field, limit: { value: 1, unit: field === "speed" ? "deg/s" : "deg/s2" } },
  };
}

function knotAt(second: number, outcome?: IAutoMovieStagingOutcome, edge: boolean = false): ISolvedKnot {
  return {
    second,
    pose: { bodies: [] },
    asked: [],
    parts:
      outcome === undefined
        ? []
        : [
            {
              pose: { bodies: [] },
              answers: [{ statement: edge ? -1 : 3, pair: -1, part: edge ? "edge" : null, outcome }],
              limits: [],
              rounds: 1,
              stopped: "settled",
              eased: true,
            },
          ],
  };
}

function spanOf(seconds: readonly number[]): ISpanWork {
  const interval = { start: seconds[0]!, end: seconds.at(-1)! };
  return {
    span: {
      interval,
      violated: interval,
      violations: new Int32Array(0),
      statements: Int32Array.of(3),
      worst: interval.start,
      seconds: Float64Array.from(seconds),
      unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }],
    },
    between: [],
    knots: seconds.map((second) => knotAt(second)),
    corrections: [],
    swings: [],
    findings: [],
    halved: [],
    under: null,
  };
}

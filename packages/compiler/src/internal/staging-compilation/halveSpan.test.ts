import type { IAutoMovieResolvedViolation, IAutoMovieStagingOutcome } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";
import { halveSpan } from "./halveSpan";

describe("Halving the time between solved seconds", (): void => {
  test("a miss that falls with its time needs few solves and leaves nothing to tell", (): void => {
    // The error of a cubic falls with the fourth power, to 1/4096 after three halvings.
    const { solves, ended } = refine(spanOf([0, 1]), (start, end) => (end - start) ** 4);
    assert.equal(solves, 1 + 2 + 4);
    assert.deepEqual(ended, []);
  });

  test("a miss that no halving takes away ends after ten vain ones, and all of it is told", (): void => {
    const { solves, ended } = refine(spanOf([0, 1]), () => 1);
    assert.equal(solves, 1 + 10);
    assert.equal(ended.length, 1 + solves);
    assert.deepEqual([ended[0]!.work, ended[0]!.bodies, ended[0]!.rounds], ["refinement", ["b"], 10]);
    assert.deepEqual(ended[0]!.remains, { value: 1, unit: "m" });
  });

  test("each time between two first seconds has its own ten", (): void => {
    assert.equal(refine(spanOf([0, 1, 3]), () => 1).solves, 2 * (1 + 10));
  });

  test("a single narrow miss is followed through ten halvings", (): void => {
    const { solves, ended } = refine(spanOf([0, 1]), (start, end) => (start < 0.3 && 0.3 < end ? 1 : 0));
    assert.equal(solves, 10);
    assert.equal(ended.length, 1);
    assert.equal(ended[0]!.interval.end - ended[0]!.interval.start, 1 / 1024);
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

  test("a miss at a solved second and a speed that is too great add nothing", (): void => {
    const work: ISpanWork = spanOf([0, 0.5, 1]);
    const limit: IAutoMovieResolvedViolation = {
      ...missOf(0, 0.5, 1),
      statement: -1,
      of: { type: "limit", body: "b", part: "j", field: "speed", limit: { value: 1, unit: "deg/s" } },
    };
    const answer = halveSpan(work, [{ ...missOf(0, 1, 1), worst: 0.5 }, limit], IDS);
    assert.equal(answer.work, work);
    assert.deepEqual(answer.ended, []);
  });
});

const IDS: readonly string[] = ["a", "b"];
const MET: IAutoMovieStagingOutcome = { type: "met", remains: { value: 0, unit: "m" }, by: "proof" };
const NEAREST: IAutoMovieStagingOutcome = { type: "nearest", remains: { value: 1, unit: "m" }, against: [] };

/** Halve until nothing is added, with a miss that follows from each time between two seconds. */
function refine(
  start: ISpanWork,
  missed: (start: number, end: number) => number,
): { readonly solves: number; readonly ended: ReturnType<typeof halveSpan>["ended"] } {
  let work: ISpanWork = start;
  for (;;) {
    const { knots } = work;
    const violations: readonly IAutoMovieResolvedViolation[] = knots.slice(1).flatMap(({ second }, index) => {
      const amount: number = missed(knots[index]!.second, second);
      return amount > 0.001 ? [missOf(knots[index]!.second, second, amount)] : [];
    });
    const next: ReturnType<typeof halveSpan> = halveSpan(work, violations, IDS);
    if (next.work === work) return { solves: work.between.length, ended: next.ended };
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

function knotAt(second: number, outcome?: IAutoMovieStagingOutcome): ISolvedKnot {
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
              answers: [{ statement: 3, pair: -1, part: null, outcome }],
              limits: [],
              rounds: 1,
              stopped: "settled",
              eased: true,
              firm: null,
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
      price: 1,
      unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }],
    },
    between: [],
    knots: seconds.map((second) => knotAt(second)),
    corrections: [],
    halved: [],
    under: null,
  };
}

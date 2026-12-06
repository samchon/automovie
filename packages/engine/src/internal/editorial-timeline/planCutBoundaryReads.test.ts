import type { IAutoMovieClip } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICutBoundaryPlan } from "./ICutBoundaryPlan";
import { planCutBoundaryReads } from "./planCutBoundaryReads";

const A: IAutoMovieClip[] = [];
const B: IAutoMovieClip[] = [];
const C: IAutoMovieClip[] = [];

describe("planCutBoundaryReads", (): void => {
  test("no demand plans nothing", (): void => {
    assert.deepEqual(planCutBoundaryReads([]), {
      sources: [],
      reads: [],
      left: [],
      right: [],
    });
  });

  test("repeated cuts share their sources and reads", (): void => {
    const plan: ICutBoundaryPlan = planCutBoundaryReads([
      { outgoing: A, end: 1.5, incoming: B, start: 0 },
      { outgoing: A, end: 1.5, incoming: B, start: 0 },
    ]);
    assert.equal(plan.sources.length, 2);
    assert.equal(plan.sources[0], A);
    assert.equal(plan.sources[1], B);
    assert.deepEqual(plan.reads, [
      { source: 0, time: 1.5, outgoing: true },
      { source: 1, time: 0, outgoing: false },
    ]);
    assert.deepEqual(plan.left, [0, 0]);
    assert.deepEqual(plan.right, [1, 1]);
  });

  test("one clip list read on both sides of a second keeps two reads", (): void => {
    const plan: ICutBoundaryPlan = planCutBoundaryReads([
      { outgoing: A, end: 2, incoming: B, start: 0 },
      { outgoing: B, end: 1, incoming: A, start: 2 },
      { outgoing: C, end: 1, incoming: B, start: 1 },
    ]);
    assert.equal(plan.sources.length, 3);
    assert.equal(plan.sources[2], C);
    assert.deepEqual(plan.reads, [
      { source: 0, time: 2, outgoing: true },
      { source: 1, time: 0, outgoing: false },
      { source: 1, time: 1, outgoing: true },
      { source: 0, time: 2, outgoing: false },
      { source: 2, time: 1, outgoing: true },
      { source: 1, time: 1, outgoing: false },
    ]);
    assert.deepEqual(plan.left, [0, 2, 4]);
    assert.deepEqual(plan.right, [1, 3, 5]);
  });
});

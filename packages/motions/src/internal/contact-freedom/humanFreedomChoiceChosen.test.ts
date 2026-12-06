import type { IAutoMovieMotionHumanFreedomChoice } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFreedomChoiceChosen } from "./humanFreedomChoiceChosen";

const BOUNDED: IAutoMovieMotionHumanFreedomChoice.IFreedom = { kind: "bounded", step: 1, least: -20, greatest: 20 };
const choose = (
  tried: number[][],
  miss: (v: number) => number,
  freedom: IAutoMovieMotionHumanFreedomChoice.IFreedom = BOUNDED,
): IAutoMovieMotionHumanFreedomChoice.IChoice =>
  humanFreedomChoiceChosen({ tried, freedoms: [freedom], judge: (values) => [miss(values[0]!)] });

test("refuses a pose with no tried values", (): void => {
  assert.throws(() => choose([], (v) => v), /no candidate/);
});

test("keeps a tried value that holds exactly and searches no further", (): void => {
  let reads: number = 0;
  const choice = humanFreedomChoiceChosen({
    tried: [[2], [5], [7]],
    freedoms: [BOUNDED],
    judge: (values) => {
      reads++;
      return [Math.abs(values[0]! - 5)];
    },
  });
  assert.deepEqual(choice, { values: [5], miss: 0 });
  // [2] and [5] are read; [7] and every search step are not.
  assert.equal(reads, 2);
});

test("walks by the step and then by its halving shares onto a least miss between the grid points", (): void => {
  // 2.625 = 2 + 1/2 + 1/8: whole steps reach 3, the half step 2.5 and the
  // eighth 2.625, where the miss is zero.
  assert.deepEqual(choose([[0]], (v) => Math.abs(v - 2.625)), { values: [2.625], miss: 0 });
});

test("clamps a bounded value to its range and wraps a periodic one into (-period/2, period/2]", (): void => {
  assert.deepEqual(choose([[15]], (v) => Math.abs(v - 30)), { values: [20], miss: 10 });
  const wrapped: IAutoMovieMotionHumanFreedomChoice.IFreedom = { kind: "wrapped", step: 15, period: 360 };
  assert.deepEqual(choose([[350]], (v) => Math.abs(v + 10), wrapped), { values: [-10], miss: 0 });
  assert.deepEqual(choose([[-190]], (v) => Math.abs(v - 170), wrapped), { values: [170], miss: 0 });
});

test("restarts from the other tried values, least missed first, when the first search ends in a local least miss", (): void => {
  // A broad basin at 0 that misses by 0.5 and a narrow one at 10 that holds:
  // [1] misses least and its search ends at 0; the restart from [8] reaches 10.
  const miss = (v: number): number => Math.min(Math.abs(v) + 0.5, 3 * Math.abs(v - 10));
  assert.deepEqual(choose([[1], [8]], miss), { values: [10], miss: 0 });
});

test("spends no more than its budget of 48 search reads", (): void => {
  let reads: number = 0;
  const choice = humanFreedomChoiceChosen({
    tried: [[0]],
    freedoms: [{ kind: "bounded", step: 1, least: -10_000, greatest: 10_000 }],
    judge: (values) => {
      reads++;
      return [Math.abs(values[0]! - 1000)];
    },
  });
  // One read for the tried value, then 48 single steps toward 1000.
  assert.equal(reads, 49);
  assert.deepEqual(choice, { values: [48], miss: 952 });
});

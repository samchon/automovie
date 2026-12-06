import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanInteractionMeshStepRow } from "./IHumanInteractionMeshStepRow";
import { prepareBalanceHumanInteractionMeshStep } from "./prepareBalanceHumanInteractionMeshStep";

const row = (index: number[], coef: number[], slope: number): IHumanInteractionMeshStepRow => ({
  index,
  coef,
  slope,
  curvature: 0,
});

/** The gradient a row set sums to, dense. */
function gradient(rows: readonly IHumanInteractionMeshStepRow[], size: number): number[] {
  const out: number[] = new Array(size).fill(0);
  for (const { index, coef, slope } of rows) index.forEach((at: number, j: number) => (out[at]! += slope * coef[j]!));
  return out;
}

describe("prepareBalanceHumanInteractionMeshStep", () => {
  test("weights the barrier so the combined gradient is orthogonal to it, its least norm", () => {
    const elastic = [row([0, 2], [1, -2], 3), row([1], [1], -1)];
    const barrier = [row([0, 1], [2, 1], 0.5), row([2], [1], 1)];
    const weight: number = prepareBalanceHumanInteractionMeshStep(3)([...elastic, ...barrier], elastic.length);
    const e: number[] = gradient(elastic, 3);
    const b: number[] = gradient(barrier, 3);
    const residual: number = e.reduce((sum: number, v: number, i: number) => sum + (v + weight * b[i]!) * b[i]!, 0);
    assert.ok(nclose(residual, 0, 1e-12), `${residual}`);
  });

  test("gives the closed form for one shared coordinate", () => {
    const weight: number = prepareBalanceHumanInteractionMeshStep(1)([row([0], [1], 4), row([0], [1], 2)], 1);
    assert.ok(nclose(weight, -2));
  });

  test("gives zero without a barrier gradient", () => {
    assert.equal(prepareBalanceHumanInteractionMeshStep(2)([row([0], [1], 5)], 1), 0);
    assert.equal(prepareBalanceHumanInteractionMeshStep(2)([row([0], [1], 5), row([1], [0], 3)], 1), 0);
  });
});

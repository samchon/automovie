import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";
import { prepareHumanInteractionMeshSideGradient } from "./prepareHumanInteractionMeshSideGradient";
import { prepareHumanInteractionMeshSideValue } from "./prepareHumanInteractionMeshSideValue";

const SIDE: IHumanInteractionMeshSideSide = { corners: [4, 0, 2, 1], area: 0.7, activation: 0 };
const X: Float64Array = Float64Array.of(0.3, -0.1, 0.9, 1.2, 0.4, -0.3, 0, 0, 0, -0.5, 1.1, 0.2, 0.1, 0.2, -0.6);

describe("prepareHumanInteractionMeshSideGradient", () => {
  test("matches the central difference of the side's value in every coordinate it touches", () => {
    const value = prepareHumanInteractionMeshSideValue(SIDE);
    const { index, coef } = prepareHumanInteractionMeshSideGradient(SIDE)(X);
    const h: number = 1e-6;
    index.forEach((at: number, k: number) => {
      const plus: Float64Array = X.slice();
      const minus: Float64Array = X.slice();
      plus[at]! += h;
      minus[at]! -= h;
      const numeric: number = (value(plus) - value(minus)) / (2 * h);
      assert.ok(nclose(coef[k]!, numeric, 1e-6), `${at}: ${coef[k]} vs ${numeric}`);
    });
  });

  test("indexes the four corners' coordinates in corner order", () => {
    assert.deepEqual(prepareHumanInteractionMeshSideGradient(SIDE)(X).index, [12, 13, 14, 0, 1, 2, 6, 7, 8, 3, 4, 5]);
  });

  test("sums to zero per axis: translating the side leaves its value", () => {
    const { coef } = prepareHumanInteractionMeshSideGradient(SIDE)(X);
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(nclose(coef[axis]! + coef[3 + axis]! + coef[6 + axis]! + coef[9 + axis]!, 0, 1e-12));
  });
});

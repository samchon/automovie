import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { spreadCartFigures } from "./spreadCartFigures";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("spreadCartFigures", (): void => {
  test("spans the least to the greatest figure the kind's models read", (): void => {
    // Carter's chariots read wheels of 80 to 97 cm and poles of 243 to 260 cm.
    const [wheelLow, wheelHigh] = spreadCartFigures("chariot", "wheelDiameter");
    near(wheelLow, 0.8);
    near(wheelHigh, 0.97);
    const [poleLow, poleHigh] = spreadCartFigures("chariot", "poleLength");
    near(poleLow, 2.43);
    near(poleHigh, 2.6);
  });

  test("collapses to the one figure a single model reads", (): void => {
    const [low, high] = spreadCartFigures("cart", "track");
    near(low, 57 * 0.0254);
    near(high, 57 * 0.0254);
  });
});

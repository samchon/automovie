import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readLoftChainDerivative } from "./readLoftChainDerivative";

describe("readLoftChainDerivative", () => {
  // f(y) = 3 + 2 y held exactly by its cubic Hermite rows.
  const layer = (y: number): IAutoMovieLoftChain.ILayer => ({ y, coefficients: [3 + 2 * y, -(3 + 2 * y)], slopes: [2, -2] });
  const chain: IAutoMovieLoftChain = { name: "line", basis: "spline", order: 1, rule: "polar", samples: 4, layers: [layer(0), layer(10)] };

  test("reads the coefficient rows' station derivative between layers", () => {
    const read = readLoftChainDerivative(chain, 2.5);
    assert.ok(Math.abs(read[0]! - 2) < 1e-12 && Math.abs(read[1]! + 2) < 1e-12, `${read}`);
  });
});

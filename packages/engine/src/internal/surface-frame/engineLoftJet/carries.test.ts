import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { carries } from "./carries";

const FRAME = { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] };

void test("carries second-order jets on a solid-backed chain", (): void => {
  const chain = { solid: { surface: {} }, layers: [] } as unknown as IAutoMovieLoftChain;
  assert.equal(carries(chain), true);
});

void test("refuses a chain whose layer lacks frame curvatures", (): void => {
  const layer = { y: 0, coefficients: [], slopes: [], curvatures: [], frame: FRAME, frameSlopes: FRAME };
  const chain = { name: "c", basis: "spline", order: 0, layers: [layer, { ...layer, y: 1 }] } as unknown as IAutoMovieLoftChain;
  assert.equal(carries(chain), false);
});

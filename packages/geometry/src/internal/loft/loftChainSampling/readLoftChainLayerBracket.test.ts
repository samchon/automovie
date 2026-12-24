import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readLoftChainLayerBracket } from "./readLoftChainLayerBracket";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";

const chain: IAutoMovieLoftChain = {
  name: "stack",
  order: 1,
  rule: "polar",
  samples: 4,
  layers: [0, 10, 20, 35].map(
    (y: number): IAutoMovieLoftChain.ILayer => ({
      y,
      coefficients: [0, 1, 0, 0, 0, 1],
      slopes: [0, 0, 0, 0, 0, 0],
    }),
  ),
};

describe("readLoftChainLayerBracket", () => {
  test("brackets interior stations by their neighbouring layers", () => {
    assert.deepEqual(readLoftChainLayerBracket(chain, 5), [0, 1]);
    assert.deepEqual(readLoftChainLayerBracket(chain, 27), [2, 3]);
  });

  test("hands a shared layer station to the later interval and the top to the last", () => {
    assert.deepEqual(readLoftChainLayerBracket(chain, 10), [1, 2]);
    assert.deepEqual(readLoftChainLayerBracket(chain, 0), [0, 1]);
    assert.deepEqual(readLoftChainLayerBracket(chain, 35), [2, 3]);
  });

  test("admits stations within 1e-9 mm of the ends and refuses farther ones", () => {
    assert.deepEqual(readLoftChainLayerBracket(chain, -1e-10), [0, 1]);
    assert.deepEqual(readLoftChainLayerBracket(chain, 35 + 1e-10), [2, 3]);
    assert.throws(
      () => readLoftChainLayerBracket(chain, -1e-8),
      /Station -1e-8 is outside chain stack/,
    );
    assert.throws(() => readLoftChainLayerBracket(chain, 36), /outside chain stack/);
  });
});

import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readLoftChainFrame } from "./readLoftChainFrame";

describe("readLoftChainFrame", () => {
  test("reads the horizontal frame at the station between unframed layers", () => {
    const chain: IAutoMovieLoftChain = {
      name: "plain",
      order: 1,
      rule: "polar",
      samples: 4,
      layers: [0, 10].map(
        (y: number): IAutoMovieLoftChain.ILayer => ({
          y,
          coefficients: [0, 1, 0, 0, 0, 1],
          slopes: [0, 0, 0, 0, 0, 0],
        }),
      ),
    };
    assert.deepEqual(readLoftChainFrame(chain, 3.5), {
      origin: [0, 3.5, 0],
      u: [1, 0, 0],
      v: [0, 0, 1],
    });
  });

  test("refuses a station outside the chain", () => {
    const chain: IAutoMovieLoftChain = {
      name: "plain",
      order: 1,
      rule: "polar",
      samples: 4,
      layers: [0, 10].map(
        (y: number): IAutoMovieLoftChain.ILayer => ({
          y,
          coefficients: [0, 1, 0, 0, 0, 1],
          slopes: [0, 0, 0, 0, 0, 0],
        }),
      ),
    };
    assert.throws(() => readLoftChainFrame(chain, 11), /outside chain plain/);
  });
});

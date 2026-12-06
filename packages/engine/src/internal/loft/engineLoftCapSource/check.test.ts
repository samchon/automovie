import type { IAutoMovieLoftChain } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { check } from "./check";

describe("check", () => {
  test("refuses a retained source whose point is not three components", () => {
    const pole: IAutoMovieLoftChain.IPole = {
      end: "top",
      point: [0, 12, 0],
      source: {
        station: 12,
        adjacent: 10,
        axis: { at: () => ({ origin: [0, 12, 0], u: [1, 0, 0], v: [0, 0, 1] }) },
        point: [0, 12] as unknown as [number, number, number],
        boundary: "",
        scalar: "",
      },
    };
    const chain: IAutoMovieLoftChain = {
      name: "column",
      order: 4,
      rule: "polar",
      samples: 4,
      layers: [
        { y: 0, coefficients: [], slopes: [] },
        { y: 10, coefficients: [], slopes: [] },
      ],
      pole,
    };
    assert.throws(() => check(chain, pole), /The retained original top cap of column is malformed\./);
  });
});

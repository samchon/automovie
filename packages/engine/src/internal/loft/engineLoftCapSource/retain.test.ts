import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource, IAutoMovieViewPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { retain } from "./retain";

const axis: IAutoMovieViewPart["axis"] = { at: () => ({ origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }) };

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
  pole: { end: "top", point: [0, 12, 0] },
};

describe("retain", () => {
  test("returns a chain without a native source unchanged", () => {
    assert.equal(retain(chain, axis), chain);
  });

  test("copies a poleless native chain without inventing a cap source", () => {
    const native: IAutoMovieLoftChain = {
      ...chain,
      pole: undefined,
      nativeSource: { data: { domain: [-2, 12] } } as unknown as IAutoMovieLoftSectionSource.ISource,
    };
    const copy: IAutoMovieLoftChain = retain(native, axis);
    assert.notEqual(copy, native);
    assert.deepEqual(copy, native);
  });
});

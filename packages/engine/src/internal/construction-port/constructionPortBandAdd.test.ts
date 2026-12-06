import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IConstructionPortBandJet2 } from "./IConstructionPortBandJet2";
import { constructionPortBandAdd } from "./constructionPortBandAdd";

describe("constructionPortBandAdd", () => {
  test("sums every member of the two jets", () => {
    const a: IConstructionPortBandJet2 = {
      p: [1, 2, 3],
      s: [0, 1, 0],
      v: [1, 0, 0],
      ss: [0, 0, 1],
      sv: [2, 2, 2],
      vv: [-1, 0, 0],
    };
    const b: IConstructionPortBandJet2 = {
      p: [0.5, 0, -3],
      s: [0, 1, 0],
      v: [-1, 0, 0],
      ss: [0, 0, 2],
      sv: [1, 0, -2],
      vv: [1, 4, 0],
    };
    assert.deepEqual(constructionPortBandAdd(a, b), {
      p: [1.5, 2, 0],
      s: [0, 2, 0],
      v: [0, 0, 0],
      ss: [0, 0, 3],
      sv: [3, 2, 0],
      vv: [0, 4, 0],
    });
  });
});

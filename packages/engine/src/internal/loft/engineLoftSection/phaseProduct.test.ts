import type { IAutoMovieLoftSectionPhase } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { phaseProduct } from "./phaseProduct";

describe("phaseProduct", () => {
  test("weighs both phase jets by the first two weights", () => {
    const a: IAutoMovieLoftSectionPhase = { p: [1, 2], t: [3, 4], tt: [5, 6] };
    const b: IAutoMovieLoftSectionPhase = { p: [10, 20], t: [30, 40], tt: [50, 60] };
    assert.deepEqual(phaseProduct(a, b, [0.25, 0.75, 9, 9]), { p: [7.75, 15.5], t: [23.25, 31], tt: [38.75, 46.5] });
  });
});

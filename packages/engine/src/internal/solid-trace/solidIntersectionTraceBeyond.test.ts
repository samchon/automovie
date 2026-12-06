import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidIntersectionTraceBeyond } from "./solidIntersectionTraceBeyond";

const surface = (domain?: [number, number]): IAutoMovieSolidSurface => ({ name: "arm", orientation: 1, ...(domain ? { domain } : {}), jet: () => assert.fail("never evaluated") });

describe("solidIntersectionTraceBeyond", () => {
  test("admits a station within the layers and names one outside them", () => {
    assert.deepEqual(solidIntersectionTraceBeyond(surface([0, 2]), 1), { success: true, value: undefined });
    assert.deepEqual(solidIntersectionTraceBeyond(surface([0, 2]), 3), { success: false, reason: "arm's u 3 lies outside its layers 0 to 2" });
    assert.deepEqual(solidIntersectionTraceBeyond(surface(), 3), { success: true, value: undefined });
  });
});

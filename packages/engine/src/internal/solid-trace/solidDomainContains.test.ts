import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidDomainContains } from "./solidDomainContains";

const surface = (domain?: [number, number]): IAutoMovieSolidSurface => ({ name: "s", orientation: 1, ...(domain ? { domain } : {}), jet: () => assert.fail("never evaluated") });

describe("solidDomainContains", () => {
  test("admits the closed domain of the first coordinate", () => {
    assert.equal(solidDomainContains(surface([0, 2]), 0), true);
    assert.equal(solidDomainContains(surface([0, 2]), 2), true);
    assert.equal(solidDomainContains(surface([0, 2]), -Number.MIN_VALUE), false);
    assert.equal(solidDomainContains(surface([0, 2]), 2 + 2 ** -51), false);
  });

  test("admits every coordinate of an unbounded surface", () => {
    assert.equal(solidDomainContains(surface(), -1e300), true);
  });
});

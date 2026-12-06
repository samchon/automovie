import type { IAutoMovieMotionHumanFormationHeading } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { normalizeHeading } from "./normalizeHeading";

describe("normalizeHeading", () => {
  test("reads an absent heading and \"along\" as following the path", () => {
    assert.deepEqual(normalizeHeading(undefined), { type: "along" });
    assert.deepEqual(normalizeHeading("along"), { type: "along" });
  });

  test("reads a bare number, zero included, as a fixed heading", () => {
    assert.deepEqual(normalizeHeading(0), { type: "fixed", heading: 0 });
    assert.deepEqual(normalizeHeading(-135), { type: "fixed", heading: -135 });
  });

  test("keeps a tagged heading as given", () => {
    const tagged: IAutoMovieMotionHumanFormationHeading = { type: "fixed", heading: 90 };
    assert.equal(normalizeHeading(tagged), tagged);
  });
});

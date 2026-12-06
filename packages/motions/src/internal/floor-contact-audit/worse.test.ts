import type { IAutoMovieMotionHumanAuditMeasure } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { worse } from "./worse";

describe("worse", (): void => {
  const worst: IAutoMovieMotionHumanAuditMeasure = {
    value: 0.01,
    time: 0.5,
    where: "leftFoot",
  };

  test("takes any larger reading over an empty measure", (): void => {
    const none: IAutoMovieMotionHumanAuditMeasure = { value: 0, time: 0, where: "none" };
    assert.equal(worse(1e-12, 9, none), true);
    assert.equal(worse(0, 0, none), false);
  });

  test("takes a reading larger beyond the tie, at any second", (): void => {
    assert.equal(worse(0.011, 0.9, worst), true);
    assert.equal(worse(0.009, 0.1, worst), false);
  });

  test("breaks a tie by the earlier film second", (): void => {
    // Within 1e-9 of the worst value, the earlier second wins.
    assert.equal(worse(0.01 + 5e-10, 0.25, worst), true);
    assert.equal(worse(0.01 - 5e-10, 0.25, worst), true);
    assert.equal(worse(0.01, 0.5, worst), false);
    assert.equal(worse(0.01, 0.75, worst), false);
  });
});

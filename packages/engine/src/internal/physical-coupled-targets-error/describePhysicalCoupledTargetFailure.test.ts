import type {
  IAutoMoviePhysicalCoupledTargetFitRefused,
  IAutoMoviePhysicalCoupledTargetFitUnconverged,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describePhysicalCoupledTargetFailure } from "./describePhysicalCoupledTargetFailure";

describe("describePhysicalCoupledTargetFailure", () => {
  test("appends a refusal's detail", () => {
    const fit: IAutoMoviePhysicalCoupledTargetFitRefused = {
      step: 7,
      group: "arms",
      members: ["left", "right"],
      kind: "refused",
      reason: "geometry",
      detail: "wrist 3 cm short",
    };
    assert.equal(
      describePhysicalCoupledTargetFailure(fit),
      'Physical coupled target fit at step 7 for "arms" refused (geometry): wrist 3 cm short',
    );
  });

  test("states an unconverged fit without a detail", () => {
    const fit: IAutoMoviePhysicalCoupledTargetFitUnconverged = {
      step: 2,
      group: "legs",
      members: ["left"],
      iterations: 40,
      tolerance: 1e-6,
      residual: 3e-3,
      witnesses: [],
      kind: "unconverged",
      reason: "stalled",
    };
    assert.equal(
      describePhysicalCoupledTargetFailure(fit),
      'Physical coupled target fit at step 2 for "legs" unconverged (stalled)',
    );
  });
});

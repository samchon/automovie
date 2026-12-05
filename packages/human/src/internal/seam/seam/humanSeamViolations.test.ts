import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamViolations } from "./humanSeamViolations";

describe("humanSeamViolations", () => {
  const tolerance: IAutoMovieHumanSeamConstruction.ITolerance = { gap: 1, angle: 0.1, curvature: 0.01 };
  const bad: IAutoMovieHumanSeamConstruction.IMeasure = { gap: 2, angle: 0.2, curvature: 0.02 };

  test("checks the gap for G0, the angle too for G1 and the curvature too for G2", () => {
    assert.deepEqual(humanSeamViolations(bad, "G0", tolerance), ["gap 2 mm > 1 mm"]);
    assert.deepEqual(humanSeamViolations(bad, "G1", tolerance), ["gap 2 mm > 1 mm", "angle 0.2 rad > 0.1 rad"]);
    assert.deepEqual(humanSeamViolations(bad, "G2", tolerance), [
      "gap 2 mm > 1 mm",
      "angle 0.2 rad > 0.1 rad",
      "curvature jump 0.02 /mm > 0.01 /mm",
    ]);
  });

  test("accepts a reading at its tolerance", () => {
    assert.deepEqual(humanSeamViolations(tolerance, "G2", tolerance), []);
  });
});

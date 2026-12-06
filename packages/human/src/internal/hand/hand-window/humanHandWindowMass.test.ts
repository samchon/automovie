import type { IAutoMovieHumanHandWindow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanHandWindowMass } from "./humanHandWindowMass";

const TOLERANCE: number = 1e-12;

describe("humanHandWindowMass", () => {
  // Footprint half extents 0.5 x 10 = 5 mm along and 0.25 x 8 = 2 mm across;
  // peak height 0.2 x 3 = 0.6 mm.
  const mass: IAutoMovieHumanHandWindow.IMass = { height: 0.2, length: 0.5, width: 0.25 };
  const size: IAutoMovieHumanHandWindow.IMassSize = { length: 10, width: 8, depth: 3 };

  test("stands at its share of the depth over its middle", () => {
    assert.ok(Math.abs(humanHandWindowMass(mass, size, 0, 0) - 0.6) <= TOLERANCE);
  });

  test("reads the bump at the offsets over the footprint's half extents", () => {
    // s = 2.5 mm is half the half length: (1 - 0.25)^3 = 0.421875.
    assert.ok(Math.abs(humanHandWindowMass(mass, size, 2.5, 0) - 0.6 * 0.421875) <= TOLERANCE);
    assert.ok(Math.abs(humanHandWindowMass(mass, size, 0, -1) - 0.6 * 0.421875) <= TOLERANCE);
  });

  test("adds nothing outside the footprint", () => {
    assert.equal(humanHandWindowMass(mass, size, 5, 0), 0);
    assert.equal(humanHandWindowMass(mass, size, 4, 1.5), 0);
  });
});

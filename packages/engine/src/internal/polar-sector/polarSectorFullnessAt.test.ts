import type { IAutoMoviePolarSector } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { polarSectorFullnessAt } from "./polarSectorFullnessAt";
import { readPolarSectorJet } from "./readPolarSectorJet";

describe("polarSectorFullnessAt", () => {
  const a: IAutoMoviePolarSector.IGuide = { angle: 0, value: 2, slope: 0.3, curvature: -1 };
  const b: IAutoMoviePolarSector.IGuide = { angle: Math.PI / 2, value: 1, slope: -0.2, curvature: 0.5 };

  it("inverts the sector rule at its middle", () => {
    for (const middle of [1.9, 0.4, 3]) {
      const full: number = polarSectorFullnessAt(a, b, Math.PI / 2, middle);
      assert.ok(Math.abs(readPolarSectorJet(a, b, Math.PI / 2, full, 0.5)[0] - middle) <= 1e-12);
    }
  });

  it("needs no fullness between equal flat guides at their radius", () => {
    const flat: IAutoMoviePolarSector.IGuide = { angle: 0, value: 1, slope: 0, curvature: 0 };
    assert.equal(polarSectorFullnessAt(flat, flat, 1, 1), 0);
    assert.equal(polarSectorFullnessAt(flat, flat, 1, 1.25), 0.25);
  });
});

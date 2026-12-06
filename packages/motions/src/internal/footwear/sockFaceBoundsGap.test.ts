import type { IAutoMoviePropBox } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { sockFaceBoundsGap } from "./sockFaceBoundsGap";

const unit: IAutoMoviePropBox = {
  min: { x: 0, y: 0, z: 0 },
  max: { x: 1, y: 1, z: 1 },
};

describe("sockFaceBoundsGap", () => {
  it("reads the widest separation along any axis", () => {
    const beside: IAutoMoviePropBox = {
      min: { x: 1.25, y: -2, z: 0.5 },
      max: { x: 2, y: -1.5, z: 0.75 },
    };
    assert.equal(sockFaceBoundsGap(unit, beside), 1.5);
    assert.equal(sockFaceBoundsGap(beside, unit), 1.5);
  });

  it("reads the shallowest overlap as a negative gap", () => {
    const inside: IAutoMoviePropBox = {
      min: { x: 0.25, y: 0.5, z: 0.125 },
      max: { x: 0.75, y: 2, z: 0.875 },
    };
    // The y faces overlap least: 0.5 - 1.
    assert.equal(sockFaceBoundsGap(unit, inside), -0.5);
  });

  it("reads touching faces as no gap", () => {
    const touching: IAutoMoviePropBox = {
      min: { x: 1, y: 0, z: 0 },
      max: { x: 2, y: 1, z: 1 },
    };
    assert.equal(sockFaceBoundsGap(unit, touching), 0);
  });
});

import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalHullErode } from "./preparePhysicalHullErode";

describe("preparePhysicalHullErode", () => {
  it("shrinks a unit cube inward by the depth on every face", () => {
    // Eroding [0, 1]³ by 0.25 leaves the cube [0.25, 0.75]³.
    const points: IAutoMovieVector3[] = [];
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) points.push({ x, y, z });
    const eroded = preparePhysicalHullErode(points)(0.25);
    assert.equal(eroded.length, 8);
    for (const p of eroded)
      for (const value of [p.x, p.y, p.z])
        assert.ok(Math.min(Math.abs(value - 0.25), Math.abs(value - 0.75)) <= 1e-12, `${value}`);
  });

  it("refuses a depth that leaves no volume", () => {
    const points: IAutoMovieVector3[] = [];
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) points.push({ x, y, z });
    assert.throws(() => preparePhysicalHullErode(points)(0.5));
  });
});

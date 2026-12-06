import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalHullSegment } from "./preparePhysicalHullSegment";

describe("preparePhysicalHullSegment", () => {
  it("finds the maximum depth on a segment through a unit cube", () => {
    // The segment crosses the cube [0, 1]³ along its centre line; depth peaks
    // at the centre, 0.5 from every face.
    const vertices: IAutoMovieVector3[] = [];
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) vertices.push({ x, y, z });
    const depth = preparePhysicalHullSegment(vertices);
    const actual: number = depth({ x: -1, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 });
    assert.ok(Math.abs(actual - 0.5) <= 1e-9, `${actual}`);
  });
});

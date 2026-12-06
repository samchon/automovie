import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { round } from "./round";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("round", () => {
  it("accepts spheres and capsules and rejects polytopes", () => {
    const shapes: IAutoMoviePhysicalShape[] = [
      { kind: "sphere", id: "s", material: "solid", radius: 1, transform: ORIGIN },
      { kind: "capsule", id: "c", material: "solid", radius: 1, halfLength: 1, transform: ORIGIN },
      { kind: "box", id: "b", material: "solid", halfExtents: { x: 1, y: 1, z: 1 }, transform: ORIGIN },
    ];
    assert.deepEqual(shapes.map(round), [true, true, false]);
  });
});

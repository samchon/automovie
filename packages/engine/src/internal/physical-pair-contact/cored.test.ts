import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { cored } from "./cored";

const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

describe("cored", () => {
  it("strips a round shape's ball and keeps a polytope", () => {
    const capsule: IAutoMoviePhysicalShape = { kind: "capsule", id: "c", material: "solid", radius: 0.25, halfLength: 1, transform: ORIGIN };
    const box: IAutoMoviePhysicalShape = { kind: "box", id: "b", material: "solid", halfExtents: { x: 1, y: 1, z: 1 }, transform: ORIGIN };
    assert.deepEqual(cored(capsule), { ...capsule, radius: 0 });
    assert.equal(cored(box), box);
  });
});

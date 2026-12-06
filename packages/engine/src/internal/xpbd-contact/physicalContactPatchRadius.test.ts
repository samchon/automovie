import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalContactPatchRadius } from "./physicalContactPatchRadius";

describe("physicalContactPatchRadius", () => {
  it("gives zero for a point and one quarter of a segment's length", () => {
    const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.equal(
      physicalContactPatchRadius([{ x: 4, y: -2, z: 7 }], normal),
      0,
    );
    assert.equal(
      physicalContactPatchRadius(
        [
          { x: 4, y: -2, z: 7 },
          { x: 2, y: -2, z: 7 },
          { x: 0, y: -2, z: 7 },
        ],
        normal,
      ),
      1,
    );
  });

  it("matches the mean lever arm of a uniformly pressed square", () => {
    const actual: number = physicalContactPatchRadius(
      [
        { x: 3, y: 5, z: 1 },
        { x: 1, y: 3, z: 1 },
        { x: 3, y: 3, z: 1 },
        { x: 1, y: 5, z: 1 },
      ],
      { x: 0, y: 0, z: 1 },
    );
    const expected: number = (Math.SQRT2 + Math.log(1 + Math.SQRT2)) / 3;
    assert(Math.abs(actual - expected) < 1e-12);
  });

  it("keeps the small hull when distinct contact heights project to repeats", () => {
    const a: number = 2 ** -24;
    const actual: number = physicalContactPatchRadius(
      [
        { x: -a, y: -a, z: 0 },
        { x: a, y: a, z: 0 },
        { x: -a, y: a, z: 0 },
        { x: a, y: -a, z: 0 },
        { x: a, y: a, z: 1 },
        { x: -a, y: -a, z: -1 },
      ],
      { x: 0, y: 0, z: 1 },
    );
    const expected: number = a * (Math.SQRT2 + Math.log(1 + Math.SQRT2)) / 3;
    assert(Math.abs(actual - expected) < 1e-18);
  });
});

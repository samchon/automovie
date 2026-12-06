import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";
import { side } from "./side";

const RING = { centre: [0, 0, 0], edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0], diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0], sharpness: [10, 0, 10, 0] } as IAutoMovieSubdivisionRing;

describe("side", () => {
  test("cuts the faces between two crease edges into a boundary ring of their own", () => {
    assert.deepEqual(side(RING, 2, 4), {
      centre: [0, 0, 0],
      edges: [-1, 0, 0, 0, -1, 0, 1, 0, 0],
      diagonals: [-1, -1, 0, 1, -1, 0],
      sharpness: [10, 0, 10],
    });
  });

  test("copies the centre instead of sharing it", () => {
    assert.notEqual(side(RING, 0, 2).centre, RING.centre);
  });
});

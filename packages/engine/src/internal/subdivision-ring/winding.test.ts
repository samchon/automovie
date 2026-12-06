import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";
import { winding } from "./winding";

// A regular valence-4 ring in the plane z = 0 around the origin, counter-clockwise.
const RING = { centre: [0, 0, 0], edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0], diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0], sharpness: [0, 0, 0, 0] } as IAutoMovieSubdivisionRing;

describe("winding", () => {
  test("sums the edge cross products of the sector, pointing along the outward normal", () => {
    assert.deepEqual(winding(RING, 0, 4), [0, 0, 4]);
    assert.deepEqual(winding(RING, 1, 3), [0, 0, 2]);
    assert.deepEqual(winding(RING, 2, 2), [0, 0, 0]);
  });
});

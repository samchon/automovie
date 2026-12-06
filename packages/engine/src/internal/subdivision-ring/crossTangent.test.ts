import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";
import { crossTangent } from "./crossTangent";

const RING = { centre: [0, 0, 0], edges: [1, 0, 0, 0, 1, 0, -1, 0, 0, 0, -1, 0], diagonals: [1, 1, 0, -1, 1, 0, -1, -1, 0, 1, -1, 0], sharpness: [10, 0, 10, 0] } as IAutoMovieSubdivisionRing;

describe("crossTangent", () => {
  test("averages the two crease edges over a one-face sector, as OpenSubdiv does", () => {
    assert.deepEqual(crossTangent(RING, 0, 1), [0.5, 0.5, 0]);
  });

  test("points into a two-face sector of a planar ring, along its bisector", () => {
    const tangent: number[] = crossTangent(RING, 0, 2);
    // The sector spans +x to -x through +y, so its tangent lies along +y.
    assert.ok(Math.abs(tangent[0]!) <= 1e-12);
    assert.ok(tangent[1]! > 0);
    assert.equal(tangent[2], 0);
  });
});

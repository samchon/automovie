import type { IAutoMovieMesh } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { share } from "./share";
import { surveyed } from "./surveyed";

const QUADS: readonly (readonly number[])[] = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
];

/** The outward-wound cube [low, high]^3. */
function cube(low: number, high: number, shift: number = 0): IPlacedContactPart {
  const positions: number[] = [];
  for (let corner: number = 0; corner < 8; ++corner) positions.push((corner & 1 ? high : low) + shift, corner & 2 ? high : low, corner & 4 ? high : low);
  const mesh: IAutoMovieMesh = { positions, normals: null, uvs: null, indices: QUADS.flatMap(([a, b, c, d]): number[] => [a!, b!, c!, a!, c!, d!]), skin: null };
  return surveyed("cube", "cube", mesh);
}

describe("share", () => {
  test("gives the whole area of a part inside the other and none of the outer part", () => {
    const outer: IPlacedContactPart = cube(0, 1);
    const inner: IPlacedContactPart = cube(0.25, 0.75);
    assert.equal(share(inner, outer), 1);
    assert.equal(share(outer, inner), 0);
  });

  test("weights the inside centroids by their triangle areas", () => {
    // Shifted by 0.5 in x, the far face (x = 1.5) and the halves of the side
    // faces whose centroids lie beyond x = 1 are outside.
    const half: number = share(cube(0, 1, 0.5), cube(0, 1));
    assert.ok(half > 0 && half < 1, String(half));
  });

  test("gives zero beyond the winding reach and for a part without area", () => {
    // Area 6: no centroid farther than sqrt(6 / (2 pi)) < 1 from the box is inside.
    assert.equal(share(cube(0, 1, 3), cube(0, 1)), 0);
    const flat: IPlacedContactPart = surveyed("flat", "flat", { positions: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5], normals: null, uvs: null, indices: null, skin: null });
    assert.equal(flat.area, 0);
    assert.equal(share(flat, cube(0, 1)), 0);
  });
});

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ILeaf } from "./ILeaf";
import type { IPiece } from "./IPiece";
import { rangesMeet } from "./rangesMeet";

function leaf(low: number, high: number): ILeaf {
  return { polygon: [], low, high };
}
function piece(low: number, high: number): IPiece {
  return { node: "n", box: { min: { x: 0, y: low, z: 0 }, max: { x: 0, y: high, z: 0 } }, hull: [], low, high };
}

test("overlaps closed height ranges, touching included", () => {
  assert.equal(rangesMeet(leaf(0, 2), piece(1, 3)), true);
  assert.equal(rangesMeet(leaf(0, 2), piece(2, 3)), true);
  assert.equal(rangesMeet(leaf(0, 2), piece(2.5, 3)), false);
  assert.equal(rangesMeet(leaf(3, 4), piece(0, 2)), false);
});

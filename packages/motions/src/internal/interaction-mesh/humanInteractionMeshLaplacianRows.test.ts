import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanInteractionMeshLaplacianRows } from "./humanInteractionMeshLaplacianRows";

const REFERENCE: IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 2, z: 0 },
  { x: 0, y: 0, z: 4 },
];

describe("humanInteractionMeshLaplacianRows", () => {
  test("weights each kept neighbour by the closest distance over its own, normalised, the row summing to zero", () => {
    const [row] = humanInteractionMeshLaplacianRows(REFERENCE, [[1, 2, 3]], []);
    assert.deepEqual(row!.map(({ point }) => point), [0, 1, 2, 3]);
    assert.equal(row![0]!.value, 1);
    // Weights 1, 1/2 and 1/4 over their sum 7/4.
    [4 / 7, 2 / 7, 1 / 7].forEach((weight: number, k: number) => assert.ok(nclose(row![k + 1]!.value, -weight)));
    assert.ok(nclose(row!.reduce((sum, { value }) => sum + value, 0), 0, 1e-12));
  });

  test("drops a neighbour joined to the point by a bone, in either direction", () => {
    const rows = humanInteractionMeshLaplacianRows(REFERENCE, [[1, 2], [0]], [{ from: 1, to: 0, length: 1 }]);
    assert.deepEqual(rows[0]!.map(({ point }) => point), [0, 2]);
    assert.deepEqual(rows[1], []);
  });

  test("gives no row to a point without neighbours", () => {
    assert.deepEqual(humanInteractionMeshLaplacianRows(REFERENCE, [[]], []), [[]]);
  });
});

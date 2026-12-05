import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftMeshFans } from "./humanLoftMeshFans";

describe("humanLoftMeshFans", () => {
  test("appends each present cap's apex and fans it to its end row", () => {
    const positions: number[] = new Array<number>(3 * 6).fill(0);
    const indices: number[] = [];
    // Two rows of three phases.
    humanLoftMeshFans(
      [
        { end: "bottom", point: [0, -1, 0] },
        undefined,
        { end: "top", point: [0, 2, 0] },
      ],
      2,
      3,
      positions,
      indices,
    );
    assert.deepEqual(positions.slice(18), [0, -1, 0, 0, 2, 0]);
    assert.deepEqual(indices, [6, 0, 1, 6, 1, 2, 6, 2, 0, 7, 3, 4, 7, 4, 5, 7, 5, 3]);
  });

  test("adds nothing without caps", () => {
    const positions: number[] = [1, 2, 3];
    const indices: number[] = [];
    humanLoftMeshFans([undefined, undefined], 1, 1, positions, indices);
    assert.deepEqual([positions, indices], [[1, 2, 3], []]);
  });
});

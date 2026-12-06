import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { apply } from "./apply";

test("applies a matrix row by row to a column vector", () => {
  // A quarter turn about +Z sends +X to +Y and +Y to -X.
  const turn: number[][] = [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ];
  assert.deepEqual(apply(turn, [1, 0, 0]), [0, 1, 0]);
  assert.deepEqual(apply(turn, [0, 1, 0]), [-1, 0, 0]);
  // Rows dot the vector: (1·2 + 2·3 + 3·4, 0, 4·4).
  assert.deepEqual(
    apply(
      [
        [1, 2, 3],
        [0, 0, 0],
        [0, 0, 4],
      ],
      [2, 3, 4],
    ),
    [20, 0, 16],
  );
});

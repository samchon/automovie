import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vectorMeanArchetypeMassArithmetic } from "./vectorMeanArchetypeMassArithmetic";

test("takes the weighted centre of points one coordinate at a time", (): void => {
  // (3·(0, 4, -2) + 1·(8, 0, 2)) / 4.
  const { x, y, z } = vectorMeanArchetypeMassArithmetic(
    [
      { x: 0, y: 4, z: -2 },
      { x: 8, y: 0, z: 2 },
    ],
    [3, 1],
  );
  assert.ok(Math.hypot(x - 2, y - 3, z + 1) <= 8 * Number.EPSILON);
});

test("keeps each coordinate finite when the weights' total overflows", (): void => {
  const max: number = Number.MAX_VALUE;
  assert.deepEqual(
    vectorMeanArchetypeMassArithmetic(
      [
        { x: 1, y: -2, z: 0 },
        { x: 3, y: -2, z: 0 },
      ],
      [max, max],
    ),
    { x: 2, y: -2, z: 0 },
  );
});

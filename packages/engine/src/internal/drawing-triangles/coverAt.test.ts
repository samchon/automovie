import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { coverAt } from "./coverAt";

const RING: number[] = [0, 1, 2, 3, 4];
// A counter-clockwise arrow whose corner (2, 1) is reflex.
const ARROW = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 4 },
  { x: 2, y: 1 },
  { x: 0, y: 4 },
];

void test("counts the other ring corners in or on a corner's triangle", (): void => {
  assert.equal(coverAt(ARROW, RING, 0), 1);
});

void test("ignores the corner and its two neighbours", (): void => {
  const square = [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ];
  assert.equal(coverAt(square, [0, 1, 2, 3], 1), 0);
});

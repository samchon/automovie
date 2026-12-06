import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyEdges } from "./softBodyEdges";

test("lists each particle's present edges in neighbour order", () => {
  // A 3 x 1 strip: particle p's slot for neighbour `at` is p * 12 + at.
  const rest: number[] = new Array<number>(36).fill(-1);
  rest[1] = 1.5; // 0 -> 1, structural
  rest[9] = 3; // 0 -> 2, bending
  rest[12] = 1.5; // 1 -> 0
  rest[13] = 0; // 1 -> 2, a zero rest length is still an edge
  rest[24] = 0; // 2 -> 1
  assert.deepEqual(softBodyEdges(3, 1, rest), [
    [
      { at: 1, slot: 1, other: 1, rest: 1.5, family: 0 },
      { at: 9, slot: 9, other: 2, rest: 3, family: 2 },
    ],
    [
      { at: 0, slot: 12, other: 0, rest: 1.5, family: 0 },
      { at: 1, slot: 13, other: 2, rest: 0, family: 0 },
    ],
    [{ at: 0, slot: 24, other: 1, rest: 0, family: 0 }],
  ]);
});

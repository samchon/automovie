import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { join } from "./join";

const square: AutoMovieVector3Tuple[] = [
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
];

describe("join", () => {
  test("opens both loops at a shared vertex slit without inserting a point", () => {
    // The first strictly closest pair joins (1, 0) to (3, 0), 2 mm apart.
    const other: AutoMovieVector3Tuple[] = [
      [3, 0, 0],
      [4, 0, 0],
      [4, 1, 0],
      [3, 1, 0],
    ];
    let insertions: number = 0;
    assert.deepEqual(
      join(square, other, (): void => {
        insertions++;
      }),
      [
        [1, 0, 0],
        [1, 1, 0],
        [0, 1, 0],
        [0, 0, 0],
        [1, 0, 0],
        [3, 0, 0],
        [4, 0, 0],
        [4, 1, 0],
        [3, 1, 0],
        [3, 0, 0],
      ],
    );
    assert.equal(insertions, 0);
  });

  test("inserts the foot of the slit inside an edge and reports it once", () => {
    // A triangle's apex (0.5, 3) stands 2 mm over the middle of the top edge.
    const apex: AutoMovieVector3Tuple[] = [
      [0.5, 3, 0],
      [1.5, 4, 0],
      [-0.5, 4, 0],
    ];
    const inserted: [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple, number][] = [];
    const walk: AutoMovieVector3Tuple[] = join(square, apex, (p, a, b, t): void => {
      inserted.push([p, a, b, t]);
    });
    assert.deepEqual(inserted, [[[0.5, 1, 0], [1, 1, 0], [0, 1, 0], 0.5]]);
    assert.deepEqual(walk, [
      [0.5, 1, 0],
      [0, 1, 0],
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0.5, 1, 0],
      [0.5, 3, 0],
      [1.5, 4, 0],
      [-0.5, 4, 0],
      [0.5, 3, 0],
    ]);
  });
});

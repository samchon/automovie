import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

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

  test("passes each point once when the report adds points to the loop itself", () => {
    const top: AutoMovieVector3Tuple[] = [[0.5, 3, 0], [1.5, 4, 0], [-0.5, 4, 0]];
    const topWalk: AutoMovieVector3Tuple[] = [...top, top[0]!];
    const foot: AutoMovieVector3Tuple = [0.5, 1, 0];
    // The square in both windings. The foot stands on its edge from (1, 1) to (0, 1).
    const forward: AutoMovieVector3Tuple[] = [foot, square[3]!, square[0]!, square[1]!, square[2]!, foot];
    const backward: AutoMovieVector3Tuple[] = [foot, square[2]!, square[1]!, square[0]!, square[3]!, foot];
    for (const [loop, walk] of [[square, forward], [[...square].reverse(), backward]] as const)
      // Further points of the owner before the foot, behind it, on both sides, or none.
      for (const [before, after] of [[0, 0], [1, 0], [0, 1], [2, 3]] as const)
        for (const last of [false, true]) {
          const ring: AutoMovieVector3Tuple[] = [...loop];
          const told: AutoMovieVector3Tuple[] = [];
          const report = (p: AutoMovieVector3Tuple, a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): void => {
            const at: number = ring.indexOf(a);
            assert.equal(ring[(at + 1) % ring.length], b);
            const knots = (count: number, from: number): AutoMovieVector3Tuple[] =>
              Array.from({ length: count }, (_, k) => [from + k / 100, 1.01, 0]);
            ring.splice(at + 1, 0, ...knots(before, 0.6), p, ...knots(after, 0.4));
            told.push(p);
          };
          const joined: AutoMovieVector3Tuple[] = last ? join(top, ring, report) : join(ring, top, report);
          assert.deepEqual(joined, last ? [...topWalk, ...walk] : [...walk, ...topWalk]);
          // Both ends of the slit are the point that the loop now holds.
          assert.deepEqual(told, [foot]);
          const ends: AutoMovieVector3Tuple[] = joined.filter((p) => p === told[0]);
          assert.equal(ends.length, 2);
          assert.equal(ring.filter((p) => p === told[0]).length, 1);
          assert.equal(ring.length, 5 + before + after);
        }
  });

  test("keeps a point that the report moves, on both loops", () => {
    // Two crossing edges one unit apart, each with its foot in the middle.
    const a: AutoMovieVector3Tuple[] = [[-1, 0, 0], [1, 0, 0], [0, 0, -1]];
    const b: AutoMovieVector3Tuple[] = [[0, -1, 1], [0, 1, 1], [0, 0, 2]];
    const rings: AutoMovieVector3Tuple[][] = [[...a], [...b]];
    const walk: AutoMovieVector3Tuple[] = join(rings[0]!, rings[1]!, (p, from): void => {
      const ring: AutoMovieVector3Tuple[] = rings.find((points) => points.includes(from))!;
      // The curve behind an edge can lie beside its chord.
      p[2] += 0.125;
      ring.splice(ring.indexOf(from) + 1, 0, p);
    });
    const feet: AutoMovieVector3Tuple[] = [[0, 0, 0.125], [0, 0, 1.125]];
    assert.deepEqual(walk, [
      feet[0], a[1], a[2], a[0], feet[0],
      feet[1], b[1], b[2], b[0], feet[1],
    ]);
    assert.deepEqual(rings, [[a[0], feet[0], a[1], a[2]], [b[0], feet[1], b[1], b[2]]]);
  });

  /** A walk whose first 33 points stand on a line one unit apart. */
  const floor: AutoMovieVector3Tuple[] = [
    ...Array.from({ length: 33 }, (_, x): AutoMovieVector3Tuple => [x, 0, 0]), [32, -10, 0], [0, -10, 0],
  ];
  /** A walk along a line two over the floor, with two points over each of its edges. The named ones stand one over it. */
  const comb = (...low: readonly number[]): AutoMovieVector3Tuple[] => [
    ...Array.from({ length: 64 }, (_, m): AutoMovieVector3Tuple => [m / 2 + 0.25, low.includes(m) ? 1 : 2, 0]),
    [32, 12, 0], [0, 12, 0],
  ];
  /** Foot of the slit on the floor and its end on the other walk. */
  const slit = (other: AutoMovieVector3Tuple[]): [AutoMovieVector3Tuple, number, AutoMovieVector3Tuple] => {
    const feet: [AutoMovieVector3Tuple, number][] = [];
    const walk: AutoMovieVector3Tuple[] = join(floor, other, (p, from, _to, t): void => {
      feet.push([p, floor.indexOf(from) + t]);
    });
    assert.equal(feet.length, 1);
    // The floor is opened with its foot at both ends.
    return [...feet[0]!, walk[floor.length + 2]!];
  };

  test("finds the closest pair wherever it stands in a long walk", () => {
    for (let m: number = 0; m < 64; ++m) {
      const place: number = m / 2 + 0.25;
      assert.deepEqual(slit(comb(m)), [[place, 0, 0], place, [place, 1, 0]]);
    }
  });

  test("keeps the first of equally close pairs, by the first walk and then by the second", () => {
    // Points 10 and 11 stand over the same edge of the floor, and point 40 over a later one.
    const other: AutoMovieVector3Tuple[] = comb(10, 11, 40);
    assert.deepEqual(slit(other), [[5.25, 0, 0], 5.25, [5.25, 1, 0]]);
    assert.deepEqual(slit([...other].reverse()), [[5.75, 0, 0], 5.75, [5.75, 1, 0]]);
  });
});

import assert from "node:assert/strict";

import type { IAutoMovieHumanBranch, IAutoMovieVector2 } from "@automovie/interface";
import { test } from "vitest";

import { admitFigureBranches } from "./admitFigureBranches";

type Point = IAutoMovieVector2;

function admit(...outlines: (readonly Point[])[]) {
  const branch: IAutoMovieHumanBranch = {
    id: "fin", anchor: "chest",
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    sections: outlines.map((outline, at) => ({ at, outline })),
  };
  return admitFigureBranches([branch], new Set(["chest"]), "human.rig");
}

// The chord through i and j on y = x² leaves every other sample on
// the same side precisely when i and j are neighbours in cyclic order.
const ring = (n: number) => Array.from({ length: n }, (_, x) => ({ x, y: x * x }));

test("strict supporting lines and matching branch rails read only neighbouring corners", () => {
  const work = [16, 32].map((n) => {
    let reads = 0;
    const measured = (scale: number) => ring(n).map(({ x, y }) => ({
      get x() {
        ++reads;
        return scale * x + 1;
      },
      get y() {
        ++reads;
        return scale * y - 1;
      },
    }));
    const first = measured(1);
    const second = measured(2);
    const one = admit(first);
    assert.deepEqual(one.warnings.map(({ segments }) => segments), [["branches", 0, "sections"]]);
    const cap = reads;
    reads = 0;
    const two = admit(first, second);
    assert.deepEqual(two.warnings, []);
    assert.equal(two.value.length, 1);
    const paired = reads;
    const firstCorner = second[0]!;
    second[0] = second[1]!;
    assert.deepEqual(admit(first, second).warnings.map(({ segments }) => segments),
      [["branches", 0, "sections", 1, "outline"]]);
    second[0] = firstCorner;
    assert.deepEqual(admit(first, second), two);
    // An extent check, three points per turn, and two vertical
    // comparisons. In each strip direction allow both neighbouring
    // rails and their coplanar end tests, with no all-pairs scan.
    return [Math.max(0, cap - 12 * n), Math.max(0, paired - 2 * (12 + 28) * n)];
  });
  assert.deepEqual(work, [[0, 0], [0, 0]]);
});

test("branch cap winding rejects local left turns in a star and preserves overflow decisions", () => {
  const square = ring(4);
  const five = ring(5);
  const star = five.map((_, i) => five[(2 * i) % 5]!);
  const twice = [...five, ...five];
  for (const points of [star, twice]) {
    for (const [i, a] of points.entries()) {
      const b = points[(i + 1) % points.length]!;
      const c = points[(i + 2) % points.length]!;
      assert.ok((b.x - a.x) * (c.y - a.y) > (b.y - a.y) * (c.x - a.x));
    }
  }
  const huge = Number.MAX_VALUE;
  const invalid = [
    star, twice, [...square].reverse(), [square[0]!, square[0]!, ...square.slice(2)],
    [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 0, y: 3 }],
    [{ x: -huge, y: 0 }, { x: huge, y: 0 }, { x: 0, y: 1 }],
    [{ x: 0, y: 0 }, { x: huge, y: 0 }, { x: 0, y: 2 }],
  ];
  for (const points of invalid) {
    const result = admit(points, ring(points.length));
    assert.deepEqual(result.value, []);
    assert.deepEqual(result.warnings.map(({ segments }) => segments), [["branches", 0, "sections", 0, "outline"]]);
  }
  // A large coordinate alone does not imply that any product overflows.
  const thin = [{ x: 0, y: 0 }, { x: huge / 4, y: 0 }, { x: 0, y: 0.25 }];
  assert.deepEqual(admit(thin).warnings.map(({ segments }) => segments), [["branches", 0, "sections"]]);
});

test("branch strip correspondence still rejects crossed rails and diagonals on convex caps", () => {
  const cap = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];
  for (const index of [0, 1, 2, 3]) {
    const result = admit(cap, [...cap.slice(index), ...cap.slice(0, index)]);
    assert.deepEqual(result.warnings.map(({ segments }) => segments),
      index < 2 ? [] : [["branches", 0, "sections", 1, "outline"]]);
    assert.equal(result.value.length, index < 2 ? 1 : 0);
  }
});

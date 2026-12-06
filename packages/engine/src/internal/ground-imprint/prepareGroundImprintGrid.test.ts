import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareGroundImprintGrid } from "./prepareGroundImprintGrid";

test("prepareGroundImprintGrid refuses outlines that cannot lower a lattice column", (): void => {
  const invalid: readonly [
    condition: string,
    points: readonly (readonly [number, number])[],
  ][] = [
    [
      "off the lattice",
      [
        [0.5, 0],
        [3.5, 0],
        [3.5, 3],
        [0.5, 3],
      ],
    ],
    [
      "diagonal edge",
      [
        [0, 0],
        [4, 0],
        [4, 4],
      ],
    ],
    [
      "no interior lattice column",
      [
        [0, 0],
        [1, 0],
        [1, 3],
        [0, 3],
      ],
    ],
  ];
  for (const [condition, points] of invalid)
    assert.equal(
      prepareGroundImprintGrid(outline(points, 1), 1),
      null,
      condition,
    );
});

test("prepareGroundImprintGrid lowers the joined interior column in either winding", (): void => {
  const spacing: number = 0.1;
  const points: readonly IAutoMovieVector3[] = outline(
    [
      [-4, -4],
      [-2, -4],
      [-2, -2],
      [-3, -2],
      [-3, -1],
      [-4, -1],
    ],
    spacing,
  );
  const left: number = -4 * spacing;
  const join: number = -3 * spacing;
  const step: number = -2 * spacing;
  const halfway: number = (left + join) / 2;

  for (const ring of [points, points.slice().reverse()]) {
    const grid: ReturnType<typeof prepareGroundImprintGrid> =
      prepareGroundImprintGrid(ring, spacing);
    assert.ok(grid);
    assert.deepEqual(grid.bounds, {
      left,
      right: step,
      near: left,
      far: -spacing,
    });
    // Each slab is one cell wide, and their areas total five cells.
    assert.ok(Math.abs(grid.area - 0.05) < 1e-12);
    assert.equal(grid.weight(join, join), 1);
    assert.equal(grid.weight(join, step), 0);
    assert.equal(grid.weight(left, join), 0);
    assert.equal(grid.weight(step, join), 0);
    assert.ok(Math.abs(grid.weight(halfway, halfway) - 0.25) < 1e-12);
  }
});

function outline(
  points: readonly (readonly [number, number])[],
  spacing: number,
): IAutoMovieVector3[] {
  return points.map(
    ([x, z]): IAutoMovieVector3 => ({ x: x * spacing, y: 0, z: z * spacing }),
  );
}

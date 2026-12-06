import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rigSurfaceCoons } from "./rigSurfaceCoons";

/** The bilinearly blended Coons patch at (s, t) from four side curves. */
function coons(
  side: (i: number, j: number) => number[],
  columns: number,
  rows: number,
  i: number,
  j: number,
): number[] {
  const s: number = i / columns;
  const t: number = j / rows;
  return [0, 1, 2].map(
    (c: number): number =>
      (1 - t) * side(i, 0)[c]! +
      t * side(i, rows)[c]! +
      (1 - s) * side(0, j)[c]! +
      s * side(columns, j)[c]! -
      (1 - s) * (1 - t) * side(0, 0)[c]! -
      s * (1 - t) * side(columns, 0)[c]! -
      (1 - s) * t * side(0, rows)[c]! -
      s * t * side(columns, rows)[c]!,
  );
}

describe("rigSurfaceCoons", () => {
  test("writes every interior vertex as the Coons patch of the four sides", () => {
    const columns: number = 3;
    const rows: number = 2;
    // Vertex (i, j) is index j * 4 + i; the sides bend out of the plane.
    const grid: number[][] = [0, 1, 2].map((j: number): number[] =>
      [0, 1, 2, 3].map((i: number): number => j * 4 + i),
    );
    function boundary(i: number, j: number): number[] {
      return [i, j + 0.1 * i * i, Math.sin(i + 2 * j)];
    }
    const targets: Float64Array = new Float64Array(36);
    for (let j: number = 0; j <= rows; ++j)
      for (let i: number = 0; i <= columns; ++i)
        if (i === 0 || j === 0 || i === columns || j === rows)
          targets.set(boundary(i, j), 3 * grid[j]![i]!);
    const before: number[] = [...targets];
    rigSurfaceCoons(grid)(targets);
    for (const i of [1, 2]) {
      const expected: number[] = coons(boundary, columns, rows, i, 1);
      const at: number = 3 * grid[1]![i]!;
      for (let c: number = 0; c < 3; ++c)
        assert.ok(
          Math.abs(targets[at + c]! - expected[c]!) <= 1e-12,
          `(${i}, 1)[${c}]`,
        );
    }
    // Only the interior vertices 5 and 6, entries 15 to 20, are written.
    assert.deepEqual(
      [...targets.slice(0, 15), ...targets.slice(21)],
      [...before.slice(0, 15), ...before.slice(21)],
    );
  });

  test("reproduces a bilinear sheet from its edges", () => {
    // Corners (0,0,0), (2,0,0), (0,2,1), (2,2,1) with straight sides.
    const grid: number[][] = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
    ];
    const targets: Float64Array = new Float64Array(27);
    for (let j: number = 0; j < 3; ++j)
      for (let i: number = 0; i < 3; ++i)
        if (i !== 1 || j !== 1) targets.set([i, j, j / 2], 3 * grid[j]![i]!);
    rigSurfaceCoons(grid)(targets);
    assert.deepEqual([...targets.slice(12, 15)], [1, 1, 0.5]);
  });
});

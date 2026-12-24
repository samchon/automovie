import { ulps, vclose } from "@automovie/config";
import type {
  IAutoMoviePopulationLayout,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareLayoutPoint } from "./prepareLayoutPoint";

/** The places of all members of one layout. */
function places(
  count: number,
  layout: IAutoMoviePopulationLayout,
  seed: number = 7,
): IAutoMovieVector3[] {
  const read = prepareLayoutPoint(
    { id: "unit", count, layout, seed, anchor: { x: 0, y: 0, z: 0 }, facingDeg: 0 },
    layout,
  );
  return Array.from({ length: count }, (_, slot) => read(slot)!);
}

describe("prepareLayoutPoint", () => {
  test("fills a grid row by row or column by column, centred on its columns", () => {
    const grid = { kind: "grid", spacing: { x: 2, z: 1.5 } } as const;
    const byRow = places(6, { ...grid, rows: 2, columns: 3 });
    assert.deepEqual(byRow[0], { x: -2, y: 0, z: 0 });
    // The middle member of the second row, and the last.
    assert.deepEqual(byRow[4], { x: 0, y: 0, z: 1.5 });
    assert.deepEqual(byRow[5], { x: 2, y: 0, z: 1.5 });
    const byColumn = places(6, { ...grid, rows: 3, columns: 2, order: "columns" });
    // The last of the first column, and the second of the second.
    assert.deepEqual(byColumn[2], { x: -1, y: 0, z: 3 });
    assert.deepEqual(byColumn[4], { x: 1, y: 0, z: 1.5 });
  });

  test("goes on past the last row of one layer and upwards where there are more", () => {
    const grid = { kind: "grid", rows: 1, columns: 2, spacing: { x: 1, y: 3, z: 1 } } as const;
    assert.deepEqual(places(3, grid)[2], { x: -0.5, y: 0, z: 1 });
    assert.deepEqual(places(3, { ...grid, layers: 2 })[2], { x: -0.5, y: 3, z: 0 });
  });

  test("lays a wedge row k with 2k + 1 members centred on its point", () => {
    const wedge = places(9, { kind: "wedge", spacing: { x: 1, z: 1 } });
    assert.deepEqual(wedge[0], { x: 0, y: 0, z: 0 });
    // Row 1 holds the slots 1, 2 and 3, and row 2 starts at slot 4.
    assert.deepEqual(wedge[1], { x: -1, y: 0, z: 1 });
    assert.deepEqual(wedge[3], { x: 1, y: 0, z: 1 });
    assert.deepEqual(wedge[4], { x: -2, y: 0, z: 2 });
  });

  test("spreads an arc evenly over its angle and centres a lone member", () => {
    const layout = { kind: "arc", radius: 10, arcDegrees: 180 } as const;
    const arc = places(3, layout);
    assert.ok(vclose(arc[0]!, { x: -10, y: 0, z: 0 }, ulps(10, 2)));
    assert.deepEqual(arc[1], { x: 0, y: 0, z: 10 });
    assert.deepEqual(places(1, layout), [{ x: 0, y: 0, z: 10 }]);
  });

  test("strews a scatter evenly over the area of its disk", () => {
    const radius: number = 4;
    const count: number = 10_000;
    const strewn = places(count, { kind: "scatter", radius });
    const mean = (read: (point: IAutoMovieVector3) => number): number =>
      strewn.reduce((sum, point) => sum + read(point), 0) / count;
    // The standard error of a mean is the deviation of one draw over the root of the count.
    const within = (value: number, expected: number, variance: number): void =>
      assert.ok(
        Math.abs(value - expected) <= 4 * Math.sqrt(variance / count),
        `${value} of ${expected}`,
      );
    assert.ok(strewn.every(({ x, z }) => Math.hypot(x, z) <= radius + ulps(radius, 4)));
    // Even over the area, the square of the distance is even over [0, R²], and x² and z² take half of it each.
    within(mean(({ x }) => x), 0, radius ** 2 / 4);
    within(mean(({ z }) => z), 0, radius ** 2 / 4);
    within(mean(({ x, z }) => x * x + z * z), radius ** 2 / 2, radius ** 4 / 12);
  });

  test("strews the same from one seed and another from another, the layout's own included", () => {
    const scatter = { kind: "scatter", radius: 4 } as const;
    const plain = places(4, scatter);
    assert.deepEqual(places(4, scatter), plain);
    assert.notDeepEqual(places(4, scatter, 8), plain);
    assert.notDeepEqual(places(4, { ...scatter, seed: 11 }), plain);
    assert.notDeepEqual(places(4, { ...scatter, seed: 12 }), places(4, { ...scatter, seed: 11 }));
  });

  test("gives the stated places and none beyond them", () => {
    const layout: IAutoMoviePopulationLayout = {
      kind: "explicit",
      transforms: [{ id: "first", translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }],
    };
    assert.deepEqual(places(2, layout), [{ x: 1, y: 2, z: 3 }, null]);
  });
});

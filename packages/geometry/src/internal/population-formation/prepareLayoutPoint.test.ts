import { ulps, vclose } from "@automovie/config";
import type {
  IAutoMoviePopulationLayout,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareLayoutPoint } from "./prepareLayoutPoint";
import { gridPlaces } from "./gridPlaces";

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

  test("lays a wedge by a triangle about the lattice, row k with 2k + 1 members", () => {
    const wedge = places(9, {
      kind: "grid",
      rows: 3,
      columns: 5,
      spacing: { x: 1, z: 1 },
      outline: [{ x: 0, z: 0 }, { x: 2, z: 2 }, { x: -2, z: 2 }],
    });
    assert.deepEqual(wedge[0], { x: 0, y: 0, z: 0 });
    // Row 1 holds the slots 1, 2 and 3, and row 2 starts at slot 4.
    assert.deepEqual(wedge[1], { x: -1, y: 0, z: 1 });
    assert.deepEqual(wedge[3], { x: 1, y: 0, z: 1 });
    assert.deepEqual(wedge[4], { x: -2, y: 0, z: 2 });
  });

  test("shifts the rows of a stand upwards and every second one aside", () => {
    const stand = places(6, {
      kind: "grid", rows: 3, columns: 2, spacing: { x: 1, z: 2 }, rowShift: { x: 0.25, y: 0.5 }, stagger: 0.5,
    });
    assert.deepEqual(stand[0], { x: -0.5, y: 0, z: 0 });
    assert.deepEqual(stand[2], { x: 0.25, y: 0.5, z: 2 });
    assert.deepEqual(stand[4], { x: 0, y: 1, z: 4 });
  });

  test("spreads an arc evenly over its angle and centres a lone member", () => {
    const layout = { kind: "path", along: { radius: 10, from: -90, to: 90 }, ends: true } as const;
    const arc = places(3, layout);
    assert.ok(vclose(arc[0]!, { x: -10, y: 0, z: 0 }, ulps(10, 2)));
    assert.deepEqual(arc[1], { x: 0, y: 0, z: 10 });
    assert.deepEqual(places(1, layout), [{ x: 0, y: 0, z: 10 }]);
  });

  test("stands the members of a ring apart, its start taken once", () => {
    const ring = places(4, { kind: "path", along: { radius: 1, from: 0, to: 360 }, ends: true });
    const quarters = [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: -1, y: 0, z: 0 }];
    ring.forEach((point, slot) => assert.ok(vclose(point, quarters[slot]!, ulps(1, 8)), `slot ${slot}`));
  });

  test("spaces members along a line in three dimensions, beside it, and none past its end", () => {
    const layout = {
      kind: "path",
      along: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 3, z: 4 }], join: "straight" },
      spacing: 2.5,
    } as const;
    const stair = places(4, layout);
    assert.ok(vclose(stair[1]!, { x: 0, y: 1.5, z: 2 }, ulps(5, 8)));
    assert.ok(vclose(stair[2]!, { x: 0, y: 3, z: 4 }, ulps(5, 8)));
    assert.equal(stair[3], null);
    // To the right of +Z is -X.
    assert.ok(vclose(places(1, { ...layout, side: 1 })[0]!, { x: -1, y: 0, z: 0 }, ulps(5, 8)));
  });

  test("seats a spiral of points at one distance along it", () => {
    // Archimedes: 1 m from turn to turn, from 1 m to 3 m.
    const points = Array.from({ length: 65 }, (_, i) => {
      const angle: number = (i / 64) * 4 * Math.PI;
      const radius: number = 1 + (i / 64) * 2;
      return { x: Math.sin(angle) * radius, y: 0, z: Math.cos(angle) * radius };
    });
    const seats = places(40, { kind: "path", along: { points }, spacing: 0.5 });
    for (let slot: number = 1; slot < seats.length; ++slot) {
      const { x, z } = seats[slot]!;
      const last = seats[slot - 1]!;
      // A chord of half a metre falls short of its arc by its cube over 24 squared radii.
      const chord: number = Math.hypot(x - last.x, z - last.z);
      assert.ok(chord <= 0.5 + 0.001 && chord >= 0.5 - 0.5 ** 3 / 24 - 0.001, `${chord}`);
      assert.ok(Math.hypot(x, z) > Math.hypot(last.x, last.z));
    }
  });

  test("strews a scatter evenly over the area of its disk", () => {
    const radius: number = 4;
    const count: number = 10_000;
    const strewn = places(count, { kind: "scatter", over: { radius } });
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
    const scatter = { kind: "scatter", over: { radius: 4 } } as const;
    const plain = places(4, scatter);
    assert.deepEqual(places(4, scatter), plain);
    assert.notDeepEqual(places(4, scatter, 8), plain);
    assert.notDeepEqual(places(4, { ...scatter, seed: 11 }), plain);
    assert.notDeepEqual(places(4, { ...scatter, seed: 12 }), places(4, { ...scatter, seed: 11 }));
  });

  test("strews a school through a volume, each fish a distance from the others", () => {
    const layout = { kind: "scatter", over: { radii: { x: 4, y: 2, z: 3 } }, apart: 0.4 } as const;
    const school = places(200, layout);
    for (const [i, { x, y, z }] of school.entries()) {
      assert.ok((x / 4) ** 2 + (y / 2) ** 2 + (z / 3) ** 2 <= 1 + ulps(1, 16));
      for (const other of school.slice(0, i))
        assert.ok(Math.hypot(x - other.x, y - other.y, z - other.z) >= 0.4);
    }
    assert.ok(new Set(school.map(({ y }) => Math.sign(y))).size === 2);
    // One more moves none.
    assert.deepEqual(places(201, layout).slice(0, 200), school);
  });

  test("strews within an outline, clear of its holes, and over a surface", () => {
    const square = (half: number) => [
      { x: -half, z: -half }, { x: half, z: -half }, { x: half, z: half }, { x: -half, z: half },
    ];
    const yard = places(500, { kind: "scatter", over: { outline: square(2), holes: [square(1)], height: 3 } });
    for (const { x, y, z } of yard) {
      const reach: number = Math.max(Math.abs(x), Math.abs(z));
      assert.ok(reach >= 1 - ulps(2, 8) && reach <= 2 + ulps(2, 8) && y >= 0 && y < 3);
    }
    const slope = places(50, {
      kind: "scatter",
      over: { points: [{ x: 0, y: 0, z: 0 }, { x: 2, y: 2, z: 0 }, { x: 0, y: 0, z: 1 }], triangles: [0, 1, 2] },
    });
    for (const { x, y, z } of slope) {
      assert.ok(Math.abs(y - x) <= ulps(2, 8));
      assert.ok(x / 2 + z <= 1 + ulps(1, 8));
    }
  });

  test("gives the stated places and none beyond them", () => {
    const layout: IAutoMoviePopulationLayout = {
      kind: "explicit",
      transforms: [{ id: "first", translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }],
    };
    assert.deepEqual(places(2, layout), [{ x: 1, y: 2, z: 3 }, null]);
  });

  test("gridPlaces evaluates outline membership once per base layer cell instead of repeating across layers", () => {
    let spacingReads: number = 0;
    const baseSpacing = { x: 1, y: 2, z: 1 };
    const outline = [
      { x: 0, z: 0 },
      { x: 2, z: 2 },
      { x: -2, z: 2 },
    ];
    const layout = {
      kind: "grid" as const,
      rows: 5,
      columns: 7,
      layers: 6,
      get spacing() {
        ++spacingReads;
        return baseSpacing;
      },
      outline,
    };
    const got: number[] | null = gridPlaces(layout);
    assert.ok(got !== null && got.length > 0);
    // Base layer has 35 cells; 6 layers = 210 total indices.
    // Pre-fix called gridPlace 210 times (210 spacing reads); evaluating the base layer once takes <= 36 reads.
    assert.ok(spacingReads <= 40, `expected <= 40 spacing reads (1 base layer pass), got ${spacingReads}`);
    // Verify every layer repeats the exact base-layer pattern shifted by rows * columns = 35.
    const perLayer: number = 35;
    const baseCount: number = got.length / 6;
    assert.equal(got.length % 6, 0);
    for (let layer: number = 1; layer < 6; ++layer)
      for (let i: number = 0; i < baseCount; ++i)
        assert.equal(got[layer * baseCount + i], got[i]! + layer * perLayer);
  });
});

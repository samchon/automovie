import { describe, expect, it } from "vitest";

import type { IChartPoint } from "./IChartPoint";
import { prepareLocateChartPoint } from "./prepareLocateChartPoint";

const COLUMNS: number = 8;
const ROWS: number = 5;

/**
 * A tube along x whose `v` runs from 0 to `period`, closed at the end by one
 * vertex. Its last ring and its cap are a region of their own if `parted`.
 */
function tube(period: number, parted: boolean): {
  coordinates: number[];
  indices: number[];
} {
  const coordinates: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < ROWS; ++row)
    for (let column: number = 0; column < COLUMNS; ++column)
      coordinates.push(Number(parted && row === ROWS - 1), row, (period * column) / COLUMNS);
  coordinates.push(Number(parted), ROWS, 0);
  for (let row: number = 0; row < ROWS; ++row)
    for (let column: number = 0; column < COLUMNS; ++column) {
      const a: number = row * COLUMNS + column;
      const b: number = row * COLUMNS + ((column + 1) % COLUMNS);
      if (row === ROWS - 1) indices.push(a, b, ROWS * COLUMNS);
      else indices.push(a, b, b + COLUMNS, a, b + COLUMNS, a + COLUMNS);
    }
  return { coordinates, indices };
}

function weightOf({ vertices, weights }: IChartPoint, vertex: number): number {
  return vertices.reduce(
    (sum: number, own: number, k: number): number => sum + (own === vertex ? weights[k]! : 0),
    0,
  );
}

describe("prepareLocateChartPoint", (): void => {
  it("gives back every vertex and every inner place, across the seam and at any turn", (): void => {
    for (const period of [1, 2 * Math.PI, 360]) {
      const { coordinates, indices } = tube(period, false);
      const locate = prepareLocateChartPoint({ coordinates, indices }, period);
      for (let vertex: number = 0; vertex < coordinates.length / 3; ++vertex)
        expect(weightOf(locate(0, coordinates[3 * vertex + 1]!, coordinates[3 * vertex + 2]!)!, vertex)).toBe(1);
      // The last column runs over the seam.
      for (let column: number = 0; column < COLUMNS; ++column)
        for (const turn of [-2, 0, 1]) {
          const point: IChartPoint = locate(0, 1.25, period * ((column + 0.5) / COLUMNS + turn))!;
          const a: number = COLUMNS + column;
          const b: number = COLUMNS + ((column + 1) % COLUMNS);
          expect(weightOf(point, a)).toBeCloseTo(0.5, 10);
          expect(weightOf(point, b)).toBeCloseTo(0.25, 10);
          expect(weightOf(point, b + COLUMNS)).toBeCloseTo(0.25, 10);
        }
    }
  });

  it("keeps the share along the rim on the way to a cap, however its triangles are wound", (): void => {
    const { coordinates, indices } = tube(1, false);
    const pole: number = ROWS * COLUMNS;
    for (const wound of [indices, indices.slice().reverse()]) {
      const locate = prepareLocateChartPoint({ coordinates, indices: wound }, 1);
      for (let column: number = 0; column < COLUMNS; ++column) {
        const point: IChartPoint = locate(0, ROWS - 0.25, (column + 0.25) / COLUMNS)!;
        expect(weightOf(point, pole)).toBeCloseTo(0.75, 12);
        expect(weightOf(point, pole - COLUMNS + column)).toBeCloseTo(0.1875, 12);
        expect(weightOf(point, pole - COLUMNS + ((column + 1) % COLUMNS))).toBeCloseTo(0.0625, 12);
      }
    }
    // A cap that lacks one triangle leaves the pole at its own `v`.
    const whole = prepareLocateChartPoint({ coordinates, indices }, 1);
    const open = prepareLocateChartPoint({ coordinates, indices: indices.slice(0, -3) }, 1);
    expect(weightOf(whole(0, ROWS, 0.25)!, pole)).toBe(1);
    expect(weightOf(open(0, ROWS, 0)!, pole)).toBe(1);
    // In the open chart the nearest edge need not end at the requested v.
    // The triangle starting at half a turn unwraps the pole to zero and
    // reaches 5/8. Project (0, 1/4) along (-1, 5/8) from the pole.
    const projected: IChartPoint = open(0, ROWS, 0.25)!;
    expect(weightOf(projected, pole)).toBeCloseTo(79 / 89, 12);
    expect(weightOf(projected, pole - COLUMNS + 5)).toBeCloseTo(10 / 89, 12);
    // Keep only the first quarter of the cap. The nearest edge now ends
    // at v = 1/4, with projection (1/4)^2 / (1 + (1/4)^2) = 1/17.
    const quarter = prepareLocateChartPoint({ coordinates, indices: indices.slice(0, -18) }, 1);
    expect(weightOf(quarter(0, ROWS, 0.25)!, pole)).toBeCloseTo(16 / 17, 12);
  });

  it("weighs a place by the vertices of its own region alone", (): void => {
    const { coordinates, indices } = tube(1, true);
    const locate = prepareLocateChartPoint({ coordinates, indices }, 1);
    for (const [region, u] of [[0, 3.5], [0, 9], [1, 3.5], [1, -9], [1, 4.5]] as const)
      for (let step: number = 0; step < 20; ++step) {
        const { vertices, weights }: IChartPoint = locate(region, u, step / 20)!;
        expect(weights[0] + weights[1] + weights[2]).toBeCloseTo(1, 12);
        vertices.forEach((vertex: number, k: number): void => {
          if (coordinates[3 * vertex] !== region) expect(weights[k]).toBe(0);
        });
      }
    // Beyond its end a region answers with its rim.
    const rim: IChartPoint = locate(0, 3.5, 0.5 / COLUMNS)!;
    expect(weightOf(rim, 3 * COLUMNS)).toBeCloseTo(0.5, 12);
    expect(weightOf(rim, 3 * COLUMNS + 1)).toBeCloseTo(0.5, 12);
    expect(locate(2, 0, 0)).toBeNull();
  });

  it("keeps the chart it was given", (): void => {
    const { coordinates, indices } = tube(1, false);
    const locate = prepareLocateChartPoint({ coordinates, indices }, 1);
    const before: IChartPoint = locate(0, 2.25, 0.3)!;
    coordinates.fill(9);
    indices.fill(0);
    expect(locate(0, 2.25, 0.3)).toEqual(before);
  });

  it("prepares chart regions without per-triangle Array or Set allocations", (): void => {
    const { coordinates, indices } = tube(1, true);
    const origSetAdd = Set.prototype.add;
    const origMap = Array.prototype.map;
    const origFilter = Array.prototype.filter;
    let setAdds: number = 0;
    let arrayMapFilters: number = 0;
    Set.prototype.add = function <T>(this: Set<T>, value: T): Set<T> {
      ++setAdds;
      return origSetAdd.call(this, value);
    };
    Array.prototype.map = function <U>(...args: Parameters<Array<unknown>["map"]>): U[] {
      ++arrayMapFilters;
      return (origMap as (...a: unknown[]) => U[]).apply(this, args);
    };
    Array.prototype.filter = function <S>(...args: Parameters<Array<unknown>["filter"]>): S[] {
      ++arrayMapFilters;
      return (origFilter as (...a: unknown[]) => S[]).apply(this, args);
    };
    let locate!: ReturnType<typeof prepareLocateChartPoint>;
    try {
      locate = prepareLocateChartPoint({ coordinates, indices }, 1);
      locate(0, 2.25, 0.3);
      locate(1, 4.5, 0.3);
    } finally {
      Set.prototype.add = origSetAdd;
      Array.prototype.map = origMap;
      Array.prototype.filter = origFilter;
    }
    expect(setAdds).toBe(0);
    expect(arrayMapFilters).toBe(0);
  });
});

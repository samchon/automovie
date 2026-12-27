import { expect, it } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { IChartPoint } from "./IChartPoint";
import type { IChartRegion } from "./IChartRegion";
import type { INearestSurfacePoint } from "./INearestSurfacePoint";
import { locateChartPoint } from "./locateChartPoint";
import { prepareChartRegions } from "./prepareChartRegions";
import { prepareLocateChartPoint } from "./prepareLocateChartPoint";

const PERIOD: number = 2 * Math.PI;
const FAR: number = powerOfTwo(54) * PERIOD;

function measured(region: IChartRegion, u: number, v: number, limit: number): IChartPoint {
  let count: number = 0;
  const point: IChartPoint = locateChartPoint({
    ...region,
    nearest(input: ArrayLike<number>): INearestSurfacePoint | null {
      // Stop at the first excess call, even if the turn cannot advance.
      expect(++count).toBeLessThanOrEqual(limit);
      return region.nearest(input);
    },
  }, u, v);
  expect(count).toBe(limit);
  return point;
}

it("projects one copy for a short chart even when adding one turn cannot advance", (): void => {
  const chart = {
    coordinates: [0, 0, 0, 0, 1, 0, 0, 0, 1],
    indices: [0, 1, 2],
  };
  const regions = prepareChartRegions(chart, PERIOD);
  const region: IChartRegion = regions(0)!;
  const origin: IChartPoint = measured(region, 0.25, 0, 1);
  expect(origin.vertices).toEqual([0, 1, 2]);
  expect(origin.weights[0]).toBe(0.75);
  expect(origin.weights[1]).toBe(0.25);
  expect(origin.weights[2]).toBe(0);
  for (const v of [-FAR, FAR, -PERIOD, PERIOD]) {
    expect(measured(region, 0.25, v, 1)).toEqual(origin);
    expect(regions(0)).toBe(region);
  }
  expect(regions(1)).toBeNull();
});

it("unwraps the original corners before finding the extent of a region", (): void => {
  for (const phase of [-FAR, FAR]) {
    const chart = {
      coordinates: [
        0, 0, 0, 0, 1, 0, 0, 0, 1,
        0, 3, phase, 0, 4, phase, 0, 3, phase,
        0, 6, phase, 0, 7, -phase, 0, 6, 1,
      ],
      indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    };
    const region: IChartRegion = prepareChartRegions(chart, PERIOD)(0)!;
    const middle: IChartPoint = measured(region, 3.25, phase, 1);
    expect(middle.vertices).toEqual([3, 4, 5]);
    expect(middle.weights[1]).toBe(0.25);
    const last: IChartPoint = measured(region, 6.25, 0.25, 1);
    expect(last.vertices).toEqual([6, 7, 8]);
    expect(last.weights[0]).toBe(0.5);
    expect(last.weights[1]).toBe(0.25);
    expect(last.weights[2]).toBe(0.25);
    const locate = prepareLocateChartPoint(chart, PERIOD);
    expect(locate(0, 3.25, phase)).toEqual(middle);
    expect(locate(0, 6.25, phase)).toEqual(locate(0, 6.25, 0));
  }
});

it("keeps the first turn on a tie and the first face within it after a different hit", (): void => {
  const chart = {
    coordinates: [
      0, 0, 0.75, 0, 1, 0.75, 0, 0, 0.625,
      0, 0, 0.25, 0, 1, 0.25, 0, 0, 0.375,
      0, 0, 0.25, 0, 1, 0.25, 0, 0, 0.375,
    ],
    indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  };
  const region: IChartRegion = prepareChartRegions(chart, 1)(0)!;
  expect(measured(region, 0.25, 0.75, 1).vertices).toEqual([0, 1, 2]);
  for (const v of [0, powerOfTwo(54), -powerOfTwo(54)]) {
    const first: IChartPoint = measured(region, 0.25, v, 2);
    expect(first.vertices).toEqual([3, 4, 5]);
    expect(first.weights[0]).toBe(0.75);
    expect(first.weights[1]).toBe(0.25);
  }
  expect(measured(region, 0.25, 0.5, 1).vertices).toEqual([0, 1, 2]);
});

it("reduces opposite finite extremes before subtracting phases", (): void => {
  const chart = {
    coordinates: [0, 0, Number.MAX_VALUE, 0, 1, -Number.MAX_VALUE, 0, 0, 0.25],
    indices: [0, 1, 2],
  };
  const region: IChartRegion = prepareChartRegions(chart, 1)(0)!;
  for (const v of [-Number.MAX_VALUE, Number.MAX_VALUE])
    expect(measured(region, 0.25, v, 1).weights[1]).toBe(0.25);
});

it("keeps half-turn endpoints on the lower copy of a signed chart", (): void => {
  const region: IChartRegion = prepareChartRegions({
    coordinates: [
      0, 0, -1, 0, 1, -1, 0, 0, -0.5,
      0, 2, 1, 0, 3, 1, 0, 2, 0.5,
    ],
    indices: [0, 1, 2, 3, 4, 5],
  }, 1)(0)!;
  // Both faces run down by half a turn. The whole strip spans [-1.5, 1].
  expect(measured(region, 0.25, 0, 4).vertices).toEqual([0, 1, 2]);
  for (const u of [0.25, 2.25]) {
    const point: IChartPoint = measured(region, u, -0.25, 3);
    expect(point.weights[0]).toBe(0.25);
    expect(point.weights[1]).toBe(0.25);
    expect(point.weights[2]).toBe(0.5);
  }
});

it("uses the cap without projecting a triangle for either winding at distant turns", (): void => {
  const fan: number[] = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4];
  const coordinates: number[] = [
    0, 0, FAR, 0, 0, PERIOD / 4, 0, 0, PERIOD / 2, 0, 0, 3 * PERIOD / 4,
    0, 1, -FAR,
  ];
  for (const indices of [fan, fan.slice().reverse()]) {
    const region: IChartRegion = prepareChartRegions({ coordinates, indices }, PERIOD)(0)!;
    for (const v of [-FAR, 0, FAR]) {
      const point: IChartPoint = measured(region, 0.75, v, 0);
      expect(point.weights[point.vertices.indexOf(0)]).toBe(0.25);
      expect(point.weights[point.vertices.indexOf(4)]).toBe(0.75);
    }
  }
});

it("requires a finite positive turn before preparing the chart", (): void => {
  for (const period of [0, -1, Infinity, NaN])
    expect(() => prepareLocateChartPoint({ coordinates: [], indices: [] }, period))
      .toThrow(/period/u);
});

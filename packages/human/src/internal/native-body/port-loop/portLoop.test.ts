import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";
import { describe, expect, it } from "vitest";

import type { IHumanTrunkChartPoint } from "./IHumanTrunkChartPoint";
import { buildHumanPortLoopFromOutline } from "./buildHumanPortLoopFromOutline";
import { computeHumanNosePortRetreat } from "./computeHumanNosePortRetreat";
import { createHumanStraightTrunkChart } from "./createHumanStraightTrunkChart";

describe("createHumanStraightTrunkChart", () => {
  it("is invariant under rigid translation and rotation of the pelvis frame", () => {
    const basePelvis: IAutoMovieHumanSegmentFrame = {
      origin: [0, 0, 0],
      axes: [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
    };
    const start: AutoMovieVector3Tuple = [0, 100, 0];
    const end: AutoMovieVector3Tuple = [0, 600, 0];
    const up: AutoMovieVector3Tuple = [1, 0, 0];
    const query: AutoMovieVector3Tuple = [40, 250, 60];

    const chartA: (p: readonly number[]) => IHumanTrunkChartPoint =
      createHumanStraightTrunkChart(basePelvis, start, end, up);
    const pointA: IHumanTrunkChartPoint = chartA(query);
    expect(pointA.station).toBeCloseTo(150, 10);
    expect(pointA.u).toBeCloseTo(40, 10);
    expect(pointA.v).toBeCloseTo(60, 10);

    // Apply a 90-degree rotation around Z plus a translation to both pelvis and geometry.
    const shift: AutoMovieVector3Tuple = [12, -35, 80];
    function rigid(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      return [-v[1] + shift[0], v[0] + shift[1], v[2] + shift[2]];
    }
    const movedPelvis: IAutoMovieHumanSegmentFrame = {
      origin: shift,
      axes: [
        [0, 1, 0],
        [-1, 0, 0],
        [0, 0, 1],
      ],
    };
    const chartB: (p: readonly number[]) => IHumanTrunkChartPoint =
      createHumanStraightTrunkChart(
        movedPelvis,
        rigid(start),
        rigid(end),
        [0, 1, 0],
      );
    const pointB: IHumanTrunkChartPoint = chartB(rigid(query));
    expect(pointB.station).toBeCloseTo(pointA.station, 10);
    expect(pointB.u).toBeCloseTo(pointA.u, 10);
    expect(pointB.v).toBeCloseTo(pointA.v, 10);
  });
});

describe("buildHumanPortLoopFromOutline", () => {
  it("converts a circular chart ellipse and physical margin via the cylinder metric", () => {
    const centreS: number = 500;
    const centrePhi: number = 0.5;
    const semiS: number = 20;
    const semiPhi: number = 0.2;
    const radius: number = 100; // so semiPhi * radius === 20 === semiS (isotropic in cylinder metric)
    const count: number = 64;
    const outline: [number, number][] = Array.from(
      { length: count },
      (_: unknown, k: number): [number, number] => {
        const theta: number = (2 * Math.PI * k) / count;
        return [
          centreS + semiS * Math.cos(theta),
          centrePhi + semiPhi * Math.sin(theta),
        ];
      },
    );
    const marginMm: number = 4;
    const loop: IAutoMovieConstructionPortLoop = buildHumanPortLoopFromOutline(
      outline,
      16,
      marginMm,
      radius,
      1,
    );

    expect(loop.centre.station).toBeCloseTo(0.5, 10);
    expect(loop.centre.phase).toBeCloseTo(0.5, 10);
    expect(loop.semi.stationMetres).toBeCloseTo(0.02, 10);
    expect(loop.semi.phaseRadians).toBeCloseTo(0.2, 10);
    expect(loop.shape).toBeDefined();
    expect(loop.shape).toHaveLength(16);
    for (const share of loop.shape!) {
      // Base unit circle share (1.0) + physical margin (4 / 20 = 0.2) = 1.2 everywhere.
      expect(share).toBeCloseTo(1.2, 4);
    }
  });

  it("refuses degenerate outlines or non-positive radii", () => {
    expect((): IAutoMovieConstructionPortLoop =>
      buildHumanPortLoopFromOutline(
        [
          [0, 0],
          [10, 0],
          [20, 0],
        ],
        8,
        2,
        100,
        1,
      ),
    ).toThrow();
    expect((): IAutoMovieConstructionPortLoop =>
      buildHumanPortLoopFromOutline(
        [
          [0, 0],
          [10, 1],
          [0, 2],
        ],
        8,
        2,
        0,
        1,
      ),
    ).toThrow();
  });
});

describe("computeHumanNosePortRetreat", () => {
  const params: {
    readonly sillFadeExcess: number;
    readonly fullRetreatExcess: number;
    readonly maxRetreatMm: number;
  } = {
    sillFadeExcess: 0.2,
    fullRetreatExcess: 0.4,
    maxRetreatMm: 0.8,
  };

  it("attenuates sill profile linearly up to sillFadeExcess and smooth-steps retreat above it", () => {
    const atZero: { readonly sillScale: number; readonly railRetreatMm: number } =
      computeHumanNosePortRetreat(0, 5, params);
    expect(atZero.sillScale).toBe(1);
    expect(atZero.railRetreatMm).toBe(0);

    const midSill: { readonly sillScale: number; readonly railRetreatMm: number } =
      computeHumanNosePortRetreat(0.1, 5, params);
    expect(midSill.sillScale).toBeCloseTo(0.5, 12);
    expect(midSill.railRetreatMm).toBe(0);

    const midRetreat: {
      readonly sillScale: number;
      readonly railRetreatMm: number;
    } = computeHumanNosePortRetreat(0.3, 5, params);
    expect(midRetreat.sillScale).toBe(0);
    expect(midRetreat.railRetreatMm).toBeCloseTo(0.4, 12);

    const full: { readonly sillScale: number; readonly railRetreatMm: number } =
      computeHumanNosePortRetreat(0.5, 5, params);
    expect(full.sillScale).toBe(0);
    expect(full.railRetreatMm).toBeCloseTo(0.8, 12);
  });

  it("suppresses retreat when requested retreat would exceed available nose source room", () => {
    const clipped: {
      readonly sillScale: number;
      readonly railRetreatMm: number;
    } = computeHumanNosePortRetreat(0.5, 0.5, params);
    expect(clipped.railRetreatMm).toBe(0);
  });

  it("refuses negative depthExcess or unordered thresholds", () => {
    expect(() => computeHumanNosePortRetreat(-0.01, 5, params)).toThrow();
    expect(() =>
      computeHumanNosePortRetreat(0.2, 5, {
        sillFadeExcess: 0.4,
        fullRetreatExcess: 0.2,
        maxRetreatMm: 0.8,
      }),
    ).toThrow();
  });
});

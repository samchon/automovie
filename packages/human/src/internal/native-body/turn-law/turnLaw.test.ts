import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
} from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { computeHumanSectionCentreLine } from "./computeHumanSectionCentreLine";
import { computeHumanTurnHalfLeast } from "./computeHumanTurnHalfLeast";

function createOffsetSyntheticFamily(
  mirror: boolean,
  offsetU: readonly number[],
  offsetV: readonly number[],
): IAutoMovieHumanConicLoft.IFamily {
  const r: number = 10;
  return {
    name: "synthetic.centre",
    centres: [
      [0, 0, 0],
      [0, 100, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    knots: [0, 50, 100],
    layout: mirror
      ? {
          mirror: true,
          anchors: [
            { kind: "u", mid: true, guide: true },
            { kind: "v", mid: false, guide: true },
            { kind: "u", mid: true, guide: true },
          ],
          splits: [0, 0],
        }
      : {
          mirror: false,
          anchors: [
            { kind: "u", mid: false, guide: true },
            { kind: "v", mid: false, guide: true },
            { kind: "u", mid: false, guide: true },
            { kind: "v", mid: false, guide: true },
          ],
          splits: [0, 0, 0, 0],
        },
    values: mirror
      ? [
          offsetU.map((u: number): number => u + r),
          offsetU.map((u: number): number => u),
          offsetV.map((v: number): number => v + r),
          offsetU.map((u: number): number => u - r),
          [0.5, 0.5, 0.5],
          [0.5, 0.5, 0.5],
        ]
      : [
          offsetU.map((u: number): number => u + r),
          offsetV.map((v: number): number => v),
          offsetU.map((u: number): number => u),
          offsetV.map((v: number): number => v + r),
          offsetU.map((u: number): number => u - r),
          offsetV.map((v: number): number => v),
          offsetU.map((u: number): number => u),
          offsetV.map((v: number): number => v - r),
          [0.5, 0.5, 0.5],
          [0.5, 0.5, 0.5],
          [0.5, 0.5, 0.5],
          [0.5, 0.5, 0.5],
        ],
  };
}

describe("computeHumanTurnHalfLeast", () => {
  it("equals the exact quintic-smoothstep regular-offset bound (15/16) * theta * r", () => {
    expect(computeHumanTurnHalfLeast(0, 40)).toBe(0);
    expect(computeHumanTurnHalfLeast(Math.PI / 2, 0)).toBe(0);
    expect(computeHumanTurnHalfLeast(Math.PI / 2, 32)).toBeCloseTo(
      15 * Math.PI,
      12,
    );
    expect(computeHumanTurnHalfLeast(0.8, 20)).toBeCloseTo(15, 12);
  });

  it("refuses negative bend angles or concave reaches", () => {
    expect((): number => computeHumanTurnHalfLeast(-0.1, 10)).toThrow();
    expect((): number => computeHumanTurnHalfLeast(0.5, -1)).toThrow();
  });
});

describe("computeHumanSectionCentreLine", () => {
  it("returns exact zeros for path mode", () => {
    const family: IAutoMovieHumanConicLoft.IFamily =
      createOffsetSyntheticFamily(false, [2, 4, 6], [1, 3, 5]);
    const line: IAutoMovieHumanConicRecentre.ILine =
      computeHumanSectionCentreLine(family, "path");
    expect(line.u).toEqual([0, 0, 0]);
    expect(line.v).toEqual([0, 0, 0]);
  });

  it("recovers exact unsmoothed centroids when scale is zero and enforces v=0 on symmetric layouts", () => {
    const asymmetric: IAutoMovieHumanConicLoft.IFamily =
      createOffsetSyntheticFamily(false, [2, 6, 4], [1, -3, 5]);
    const exact: IAutoMovieHumanConicRecentre.ILine =
      computeHumanSectionCentreLine(asymmetric, "sections", 0);
    expect(exact.u).toEqual([2, 6, 4]);
    expect(exact.v).toEqual([1, -3, 5]);

    // Constant offset is preserved identically under any positive Gaussian smoothing scale.
    const constant: IAutoMovieHumanConicLoft.IFamily =
      createOffsetSyntheticFamily(false, [3, 3, 3], [-2, -2, -2]);
    const smoothed: IAutoMovieHumanConicRecentre.ILine =
      computeHumanSectionCentreLine(constant, "sections", 25);
    for (let k: number = 0; k < 3; ++k) {
      expect(smoothed.u[k]).toBeCloseTo(3, 12);
      expect(smoothed.v[k]).toBeCloseTo(-2, 12);
    }

    // Mirrored layout pins v identically to 0.
    const mirrored: IAutoMovieHumanConicLoft.IFamily =
      createOffsetSyntheticFamily(true, [4, 4, 4], [0, 0, 0]);
    const mirroredLine: IAutoMovieHumanConicRecentre.ILine =
      computeHumanSectionCentreLine(mirrored, "sections", 10);
    expect(mirroredLine.v).toEqual([0, 0, 0]);
    expect(mirroredLine.u[1]).toBeCloseTo(4, 12);
  });

  it("refuses a negative smoothing scale", () => {
    const family: IAutoMovieHumanConicLoft.IFamily =
      createOffsetSyntheticFamily(false, [0, 0, 0], [0, 0, 0]);
    expect((): IAutoMovieHumanConicRecentre.ILine =>
      computeHumanSectionCentreLine(family, "sections", -5),
    ).toThrow();
  });
});

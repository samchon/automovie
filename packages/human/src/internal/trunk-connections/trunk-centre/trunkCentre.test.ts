import { nclose, throwsError } from "@automovie/config";
import { AutoMovieGeometryViewChain } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import type { IHumanTrunkCentreParams } from "./IHumanTrunkCentreParams";
import type { IHumanTrunkRecentred } from "./IHumanTrunkRecentred";
import { buildHumanTrunkCentreLine } from "./buildHumanTrunkCentreLine";
import { computeHumanSectionCentroid } from "./computeHumanSectionCentroid";
import { recentreHumanTrunkFamily } from "./recentreHumanTrunkFamily";

const PARAMS: IHumanTrunkCentreParams = {
  scaleShare: 0.5,
  quadraturePhases: 360,
  quantizationStepMm: 0,
};

/** Build a synthetic bilateral conic trunk whose elliptic sections shift along u by `uShift(s)`. */
function makeShiftedBilateralTrunk(
  knots: readonly number[],
  uShifts: readonly number[],
  semiU: number,
  semiV: number,
): IAutoMovieHumanConicLoft.IFamily {
  const rho: number = Math.SQRT2 - 1;
  // Bilateral layout(0): front u, side u, side v, back u, two shoulders.
  const values: number[][] = [
    uShifts.map((c: number): number => c + semiU),
    uShifts.map((c: number): number => c),
    uShifts.map((): number => semiV),
    uShifts.map((c: number): number => c - semiU),
    uShifts.map((): number => rho),
    uShifts.map((): number => rho),
  ];
  return {
    name: "synthetic.trunk",
    centres: [
      [0, knots[0]!, 0],
      [0, knots.at(-1)!, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.bilateral(0),
    knots: [...knots],
    values,
  };
}

describe("computeHumanSectionCentroid", () => {
  test("recovers exact analytical centroid of a shifted ellipse to machine precision", () => {
    const layout: IAutoMovieHumanConicSection.ILayout =
      AutoMovieHumanConicSection.bilateral(0);
    const shiftU: number = 18;
    const rho: number = Math.SQRT2 - 1;
    const chain: IAutoMovieHumanConicSection.IChain =
      AutoMovieHumanConicSection.resolve(
        [shiftU + 80, shiftU, 110, shiftU - 80, rho, rho],
        layout,
      );
    const section: IAutoMovieViewChain.ISection = AutoMovieGeometryViewChain.of(
      chain.input,
    );
    const [cu, cv]: [number, number] = computeHumanSectionCentroid(
      section,
      360,
    );
    assert.ok(nclose(cu, shiftU, 1e-6));
    assert.ok(nclose(cv, 0, 1e-9));
  });

  test("refuses low quadrature phase counts", () => {
    const layout: IAutoMovieHumanConicSection.ILayout =
      AutoMovieHumanConicSection.bilateral(0);
    const rho: number = Math.SQRT2 - 1;
    const section: IAutoMovieViewChain.ISection = AutoMovieGeometryViewChain.of(
      AutoMovieHumanConicSection.resolve([60, 0, 60, -60, rho, rho], layout)
        .input,
    );
    assert.ok(
      throwsError(() => computeHumanSectionCentroid(section, 8), "integer >= 16"),
    );
  });
});

describe("buildHumanTrunkCentreLine & recentreHumanTrunkFamily", () => {
  test("recovers exact centroids unsmoothed (scaleShare=0), enforces v=0 on bilateral layouts, and recentres identically", () => {
    const knots: number[] = [0, 100, 200, 300];
    const shifts: number[] = [10, 20, 15, 5];
    const family: IAutoMovieHumanConicLoft.IFamily = makeShiftedBilateralTrunk(
      knots,
      shifts,
      80,
      100,
    );
    const unsmoothed: IAutoMovieHumanConicRecentre.ILine =
      buildHumanTrunkCentreLine(family, { ...PARAMS, scaleShare: 0 });
    assert.deepStrictEqual(unsmoothed.v, [0, 0, 0, 0]);
    shifts.forEach((expected: number, k: number): void => {
      assert.ok(nclose(unsmoothed.u[k]!, expected, 1e-5));
    });

    // Smoothing reduces peak-to-peak excursion while staying within [min, max].
    const smoothed: IAutoMovieHumanConicRecentre.ILine =
      buildHumanTrunkCentreLine(family, PARAMS);
    const spanRaw: number = Math.max(...shifts) - Math.min(...shifts);
    const spanSmooth: number =
      Math.max(...smoothed.u) - Math.min(...smoothed.u);
    assert.ok(spanSmooth < spanRaw);
    for (const u of smoothed.u) {
      assert.ok(u >= Math.min(...shifts) - 1e-6);
      assert.ok(u <= Math.max(...shifts) + 1e-6);
    }

    // Recentring shifts front/back extremes so the axis moves by u and world points stay invariant.
    const recentred: IHumanTrunkRecentred = recentreHumanTrunkFamily(
      family,
      { ...PARAMS, scaleShare: 0 },
    );
    knots.forEach((s: number, k: number): void => {
      assert.ok(nclose(recentred.axis.at(s).origin[0], shifts[k]!, 1e-5));
      assert.ok(nclose(recentred.values[0]![k]!, 80, 1e-5));
      assert.ok(nclose(recentred.values[3]![k]!, -80, 1e-5));
    });
  });

  test("refuses negative scaleShare or negative quantizationStepMm", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeShiftedBilateralTrunk(
      [0, 100],
      [0, 0],
      50,
      50,
    );
    assert.ok(
      throwsError(
        () => buildHumanTrunkCentreLine(family, { ...PARAMS, scaleShare: -0.1 }),
        "nonnegative",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanTrunkCentreLine(family, {
            ...PARAMS,
            quantizationStepMm: -0.01,
          }),
        "non-negative",
      ),
    );
  });
});

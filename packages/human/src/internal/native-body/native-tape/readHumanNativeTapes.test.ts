import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanF1Engineering,
  IAutoMovieViewPart,
} from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { humanConicLoftPart } from "../../conic/conic-loft/humanConicLoftPart";
import type { IHumanNativeTapeParams } from "./IHumanNativeTapeParams";
import { readHumanNativeTapes } from "./readHumanNativeTapes";

// Exact rational quadratic Bezier shoulder for a 90-degree circular arc: sqrt(2) - 1.
const CIRCLE_SHOULDER: number = Math.SQRT2 - 1;

function createSyntheticCircularCylinder(
  name: string,
  centres: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
  ],
  up: readonly [number, number, number],
  knots: readonly number[],
  radiusMm: number,
): IAutoMovieViewPart {
  const family: IAutoMovieHumanConicLoft.IFamily = {
    name,
    centres: [
      [centres[0][0], centres[0][1], centres[0][2]],
      [centres[1][0], centres[1][1], centres[1][2]],
    ],
    halves: [],
    up: [up[0], up[1], up[2]],
    knots: [...knots],
    layout: {
      mirror: false,
      anchors: [
        { kind: "u", mid: false, guide: true },
        { kind: "v", mid: false, guide: true },
        { kind: "u", mid: false, guide: true },
        { kind: "v", mid: false, guide: true },
      ],
      splits: [0, 0, 0, 0],
    },
    values: [
      knots.map((): number => radiusMm),
      knots.map((): number => 0),
      knots.map((): number => 0),
      knots.map((): number => radiusMm),
      knots.map((): number => -radiusMm),
      knots.map((): number => 0),
      knots.map((): number => 0),
      knots.map((): number => -radiusMm),
      knots.map((): number => CIRCLE_SHOULDER),
      knots.map((): number => CIRCLE_SHOULDER),
      knots.map((): number => CIRCLE_SHOULDER),
      knots.map((): number => CIRCLE_SHOULDER),
    ],
  };
  return humanConicLoftPart(family, [...knots]);
}

describe("readHumanNativeTapes", () => {
  it("measures exact 2*pi*R circumference on a synthetic circular trunk and detects forward mound growth", () => {
    const trunkRadiusMm: number = 100;
    const trunk: IAutoMovieViewPart = createSyntheticCircularCylinder(
      "synthetic.trunk",
      [
        [0, 0, 0],
        [0, 600, 0],
      ],
      [1, 0, 0],
      [0, 300, 600],
      trunkRadiusMm,
    );
    // Horizontal cylindrical breast cap protruding forward along +X at y = 400, z = 50.
    const breast: IAutoMovieViewPart = createSyntheticCircularCylinder(
      "synthetic.breast",
      [
        [90, 400, 50],
        [140, 400, 50],
      ],
      [0, 1, 0],
      [0, 25, 50],
      25,
    );
    const params: IHumanNativeTapeParams = {
      materialTag: "synthetic-tape",
      longitudinalIntervals: 16,
      rootTolerance: 1e-6,
      maxRootIterations: 48,
      wallSites: {
        hip: 100,
        omphalion: 250,
        underbust: 340,
        neck: 520,
      },
    };
    const reading: IAutoMovieHumanF1Engineering.IReading = readHumanNativeTapes(
      { trunk, breast },
      "synthetic-rev-1",
      128,
      params,
    );

    const exactCircleMm: number = 2 * Math.PI * trunkRadiusMm;
    // Inscribed 128-gon perimeter is within 0.1% of 2 * pi * R.
    expect(reading.bareBust).toBeCloseTo(exactCircleMm, 0);
    expect(reading.girths.hip).toBeCloseTo(exactCircleMm, 0);
    expect(reading.girths.omphalion).toBeCloseTo(exactCircleMm, 0);
    expect(reading.girths.underbust).toBeCloseTo(exactCircleMm, 0);
    expect(reading.girths.neck).toBeCloseTo(exactCircleMm, 0);
    // Bilateral protruding breast mound strictly expands the taut bust hull beyond bareBust.
    expect(reading.girths.bust).toBeGreaterThan(reading.bareBust + 20);
  });

  it("refuses insufficient angular samples, empty revision, or invalid solver parameters", () => {
    const trunk: IAutoMovieViewPart = createSyntheticCircularCylinder(
      "synthetic.trunk",
      [
        [0, 0, 0],
        [0, 600, 0],
      ],
      [1, 0, 0],
      [0, 300, 600],
      100,
    );
    const breast: IAutoMovieViewPart = createSyntheticCircularCylinder(
      "synthetic.breast",
      [
        [90, 400, 50],
        [140, 400, 50],
      ],
      [0, 1, 0],
      [0, 25, 50],
      25,
    );
    const params: IHumanNativeTapeParams = {
      materialTag: "synthetic-tape",
      longitudinalIntervals: 16,
      rootTolerance: 1e-6,
      maxRootIterations: 48,
      wallSites: { hip: 100, omphalion: 250, underbust: 340, neck: 520 },
    };
    expect((): IAutoMovieHumanF1Engineering.IReading =>
      readHumanNativeTapes({ trunk, breast }, "rev", 16, params),
    ).toThrow();
    expect((): IAutoMovieHumanF1Engineering.IReading =>
      readHumanNativeTapes({ trunk, breast }, "", 64, params),
    ).toThrow();
    expect((): IAutoMovieHumanF1Engineering.IReading =>
      readHumanNativeTapes({ trunk, breast }, "rev", 64, {
        ...params,
        longitudinalIntervals: 2,
      }),
    ).toThrow();
  });
});

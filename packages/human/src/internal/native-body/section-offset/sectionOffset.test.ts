import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { retractHumanSectionExtremes } from "./retractHumanSectionExtremes";
import { stretchHumanCutterMouth } from "./stretchHumanCutterMouth";

function createSyntheticFourExtremeFamily(
  radiusU: number,
  radiusV: number,
): IAutoMovieHumanConicLoft.IFamily {
  // Four (u, v) extreme pairs (+u, +v, -u, -v) + 4 conic shoulders.
  return {
    name: "synthetic.tube",
    centres: [
      [0, 0, 0],
      [0, 100, 0],
    ],
    halves: [],
    up: [1, 0, 0],
    knots: [0, 10, 30],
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
      [radiusU, radiusU, radiusU],
      [0, 0, 0],
      [0, 0, 0],
      [radiusV, radiusV, radiusV],
      [-radiusU, -radiusU, -radiusU],
      [0, 0, 0],
      [0, 0, 0],
      [-radiusV, -radiusV, -radiusV],
      [0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
    ],
    tips: [
      { from: 0, tip: -2, rings: 8 },
      { from: 30, tip: 34, rings: 8 },
    ],
  };
}

describe("retractHumanSectionExtremes", () => {
  it("retracts all four principal extremes inward by the exact distance when within lead share", () => {
    const family: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticFourExtremeFamily(10, 8);
    const retracted: IAutoMovieHumanConicLoft.IFamily =
      retractHumanSectionExtremes(family, 1.5, 0.5);

    expect(retracted.values[0]).toEqual([8.5, 8.5, 8.5]);
    expect(retracted.values[3]).toEqual([6.5, 6.5, 6.5]);
    expect(retracted.values[4]).toEqual([-8.5, -8.5, -8.5]);
    expect(retracted.values[7]).toEqual([-6.5, -6.5, -6.5]);
    // Orthogonal extreme coordinates and shoulders remain invariant.
    expect(retracted.values[1]).toEqual([0, 0, 0]);
    expect(retracted.values[8]).toEqual([0.5, 0.5, 0.5]);
  });

  it("clamps retraction to maxLeadShare of each extreme's lead so ordering never flips", () => {
    const family: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticFourExtremeFamily(10, 4);
    const retracted: IAutoMovieHumanConicLoft.IFamily =
      retractHumanSectionExtremes(family, 8, 0.25);

    // +u lead is 10 -> clamped to 2.5; +v lead is 4 -> clamped to 1.0.
    expect(retracted.values[0]![0]).toBeCloseTo(7.5, 12);
    expect(retracted.values[3]![0]).toBeCloseTo(3.0, 12);
    expect(retracted.values[4]![0]).toBeCloseTo(-7.5, 12);
    expect(retracted.values[7]![0]).toBeCloseTo(-3.0, 12);
  });

  it("refuses negative distance or maxLeadShare outside (0, 1)", () => {
    const family: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticFourExtremeFamily(10, 10);
    expect((): IAutoMovieHumanConicLoft.IFamily =>
      retractHumanSectionExtremes(family, -0.1, 0.5),
    ).toThrow();
    expect((): IAutoMovieHumanConicLoft.IFamily =>
      retractHumanSectionExtremes(family, 1, 0),
    ).toThrow();
    expect((): IAutoMovieHumanConicLoft.IFamily =>
      retractHumanSectionExtremes(family, 1, 1),
    ).toThrow();
  });
});

describe("stretchHumanCutterMouth", () => {
  it("shifts only stations and tip coordinates strictly past mouthStationMm", () => {
    const family: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticFourExtremeFamily(10, 10);
    const stretched: IAutoMovieHumanConicLoft.IFamily =
      stretchHumanCutterMouth(family, 10, 4.5);

    expect(stretched.knots).toEqual([0, 10, 34.5]);
    expect(stretched.tips![0]).toEqual({ from: 0, tip: -2, rings: 8 });
    expect(stretched.tips![1]).toEqual({ from: 34.5, tip: 38.5, rings: 8 });
  });

  it("refuses negative spread", () => {
    const family: IAutoMovieHumanConicLoft.IFamily =
      createSyntheticFourExtremeFamily(10, 10);
    expect((): IAutoMovieHumanConicLoft.IFamily =>
      stretchHumanCutterMouth(family, 10, -1),
    ).toThrow();
  });
});

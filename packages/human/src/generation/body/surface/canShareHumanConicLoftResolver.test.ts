import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConicLoftResolver } from "../../../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftPart } from "../../../internal/conic/conic-loft/humanConicLoftPart";
import { humanConicLoftResolver } from "../../../internal/conic/conic-loft/humanConicLoftResolver";
import { AutoMovieHumanConicSection } from "./AutoMovieHumanConicSection";
import { canShareHumanConicLoftResolver } from "./canShareHumanConicLoftResolver";

/**
 * Synthetic conic-loft digit tube independent of any specimen preset.
 */
function makeSyntheticFamily(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 18, 36, 54];
  const radiusU: number[] = [9.2, 8.4, 7.6, 6.2];
  const radiusV: number[] = [7.8, 7.2, 6.5, 5.1];
  const values: number[][] = [
    radiusU,
    knots.map((): number => 0.2),
    knots.map((): number => -0.15),
    radiusV,
    radiusU.map((r: number): number => -r),
    knots.map((): number => -0.1),
    knots.map((): number => 0.15),
    radiusV.map((r: number): number => -r),
    knots.map((): number => 0.44),
    knots.map((): number => 0.42),
    knots.map((): number => 0.43),
    knots.map((): number => 0.41),
  ];
  return {
    name: "synthetic.digit",
    centres: [
      [0, 0, 0],
      [0, 27, 0],
      [0, 54, 0],
    ],
    halves: [6],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
    tips: [
      null,
      {
        from: 54,
        tip: 60,
        rings: 4,
      },
    ],
  };
}

describe("canShareHumanConicLoftResolver", (): void => {
  test("accepts bedded/sampling wrapper and produces bit-identical part with shared resolver cache hits", (): void => {
    const skin: IAutoMovieHumanConicLoft.IFamily = makeSyntheticFamily();
    const beddedAndTurned: IAutoMovieHumanConicLoft.IFamily = {
      ...skin,
      turn: 0.05,
      pitch: 1.5,
      tips: [
        skin.tips?.[0] ?? null,
        {
          from: 54,
          tip: 60,
          rings: 8,
        },
      ],
    };

    assert.equal(canShareHumanConicLoftResolver(skin, beddedAndTurned), true);

    const shared: IHumanConicLoftResolver = humanConicLoftResolver(skin);
    const nailStations: number[] = [36, 42, 48, 54];
    const leafStations: number[] = [0, 18, 36, 42, 48, 54];

    humanConicLoftPart(skin, nailStations, shared);
    const hitsBeforeLeaf: number = shared.hits;

    const reusedPart: IAutoMovieViewPart = humanConicLoftPart(
      beddedAndTurned,
      leafStations,
      shared,
    );
    const freshPart: IAutoMovieViewPart = humanConicLoftPart(
      beddedAndTurned,
      leafStations,
    );

    const {
      axis: reusedAxis,
      ...reusedData
    }: IAutoMovieViewPart = reusedPart;
    const {
      axis: freshAxis,
      ...freshData
    }: IAutoMovieViewPart = freshPart;

    assert.deepEqual(reusedData, freshData);
    for (let i: number = 0; i < leafStations.length; ++i) {
      const station: number = leafStations[i]!;
      assert.deepEqual(reusedAxis.at(station), freshAxis.at(station));
    }
    assert.ok(
      shared.hits > hitsBeforeLeaf,
      "reused resolver must hit cached distal stations built during nail lofting",
    );
  });

  test("rejects any change to knots, values, layout, or curvatureMatch", (): void => {
    const skin: IAutoMovieHumanConicLoft.IFamily = makeSyntheticFamily();
    const mutatedValues: number[][] = skin.values.map(
      (row: number[]): number[] => [...row],
    );
    mutatedValues[0]![0] = mutatedValues[0]![0]! + 1.0;

    const changedKnots: IAutoMovieHumanConicLoft.IFamily = {
      ...skin,
      knots: [...skin.knots],
    };
    const changedValues: IAutoMovieHumanConicLoft.IFamily = {
      ...skin,
      values: mutatedValues,
    };
    const changedLayout: IAutoMovieHumanConicLoft.IFamily = {
      ...skin,
      layout: AutoMovieHumanConicSection.limb(1),
    };
    const changedMatch: IAutoMovieHumanConicLoft.IFamily = {
      ...skin,
      curvatureMatch: {
        anchor: 0,
        stations: [0, 10, 40, 54],
      },
    };

    assert.equal(canShareHumanConicLoftResolver(skin, changedKnots), false);
    assert.equal(canShareHumanConicLoftResolver(skin, changedValues), false);
    assert.equal(canShareHumanConicLoftResolver(skin, changedLayout), false);
    assert.equal(canShareHumanConicLoftResolver(skin, changedMatch), false);

    assert.notDeepEqual(
      humanConicLoftResolver(skin).resolve(0),
      humanConicLoftResolver(changedValues).resolve(0),
    );
  });
});

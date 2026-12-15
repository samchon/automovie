import { AutoMovieCoreLoftPoint } from "@automovie/core";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConicLoftResolver } from "../internal/conic/conic-loft/IHumanConicLoftResolver";
import { humanConicLoftResolver } from "../internal/conic/conic-loft/humanConicLoftResolver";
import { humanCalibratedSection } from "../internal/result/humanCalibratedSection";
import { AutoMovieHumanConicLoft } from "./AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "./AutoMovieHumanConicSection";
import { sampleHumanConicRing } from "./sampleHumanConicRing";

/**
 * Synthetic 3-centre bent conic tube with non-zero roll, independent of any
 * specimen preset.
 */
function makeBentFamily(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 20, 40, 60];
  const radiusU: number[] = [18, 16, 14, 12];
  const radiusV: number[] = [14, 13, 12, 10];
  const values: number[][] = [
    radiusU,
    knots.map((): number => 0.4),
    knots.map((): number => -0.3),
    radiusV,
    radiusU.map((r: number): number => -r),
    knots.map((): number => -0.2),
    knots.map((): number => 0.25),
    radiusV.map((r: number): number => -r),
    knots.map((): number => 0.43),
    knots.map((): number => 0.41),
    knots.map((): number => 0.44),
    knots.map((): number => 0.42),
  ];
  return {
    name: "synthetic.bent",
    centres: [
      [0, 0, 0],
      [0, 30, 0],
      [12, 60, 6],
    ],
    halves: [10],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
    roll: {
      knots,
      values: [0, 0.12, 0.2, 0.28],
    },
  };
}

describe("sampleHumanConicRing", (): void => {
  test("matches full AutoMovieHumanConicLoft sampling to <= 1e-12 mm at section stations", (): void => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeBentFamily();
    const stations: number[] = [0, 15, 30, 45, 60];
    const resolver: IHumanConicLoftResolver = humanConicLoftResolver(family);
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      stations,
      resolver,
    );
    assert.ok(loft.chain !== null);
    const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
    const axis: IAutoMovieViewAxis.IAxis = AutoMovieHumanConicLoft.axis(family);
    const phaseCount: number = 32;

    for (let i: number = 0; i < stations.length; ++i) {
      const station: number = stations[i]!;
      const direct: Float64Array | null = sampleHumanConicRing(
        resolver.resolve(station).input,
        axis.at(station),
        phaseCount,
      );
      assert.ok(direct !== null, `station ${station} must sample directly`);
      const reference: (phase: number) => number[] = humanCalibratedSection(
        AutoMovieCoreLoftPoint.sampler(chain, station),
      );
      for (let j: number = 0; j < phaseCount; ++j) {
        const expected: number[] = reference((2 * Math.PI * j) / phaseCount);
        const off: number = 3 * j;
        assert.ok(
          Math.abs(direct[off]! - expected[0]!) <= 1e-12,
          `station ${station} phase ${j} x`,
        );
        assert.ok(
          Math.abs(direct[off + 1]! - expected[1]!) <= 1e-12,
          `station ${station} phase ${j} y`,
        );
        assert.ok(
          Math.abs(direct[off + 2]! - expected[2]!) <= 1e-12,
          `station ${station} phase ${j} z`,
        );
      }
    }
  });

  test("returns null on faulted chain inputs so callers fall back cleanly", (): void => {
    const direct: Float64Array | null = sampleHumanConicRing(
      {
        points: [
          [0, 0],
          [1, 0],
          [0, 1],
        ],
        tangents: [
          [0, 1],
          [-1, 0],
          [0, -1],
        ],
        shoulders: [0.4, 0.4, 0.4],
      },
      {
        origin: [0, 0, 0],
        u: [1, 0, 0],
        v: [0, 0, 1],
      },
      16,
    );
    assert.equal(direct, null);
  });

  test("tail-sliced crown cap loft with 32 lead-in stations matches full-length loft to <= 1e-12 mm", (): void => {
    const knots: number[] = [0, 40, 80, 120, 160, 200, 240];
    const radiusU: number[] = [40, 42, 39, 36, 33, 28, 18];
    const radiusV: number[] = [32, 34, 31, 29, 27, 23, 15];
    const values: number[][] = [
      radiusU,
      knots.map((): number => 0.3),
      knots.map((): number => -0.2),
      radiusV,
      radiusU.map((r: number): number => -r),
      knots.map((): number => -0.2),
      knots.map((): number => 0.2),
      radiusV.map((r: number): number => -r),
      knots.map((): number => 0.44),
      knots.map((): number => 0.43),
      knots.map((): number => 0.44),
      knots.map((): number => 0.43),
    ];
    const family: IAutoMovieHumanConicLoft.IFamily = {
      name: "synthetic.crowned",
      centres: [
        [0, 0, 0],
        [0, 240, 0],
      ],
      halves: [],
      up: [1, 0, 0],
      layout: AutoMovieHumanConicSection.limb(0),
      knots,
      values,
      tips: [null, { from: 228, tip: 244, centre: [4, 0], own: true }],
    };
    const stations: number[] = Array.from(
      { length: 121 },
      (_: unknown, i: number): number => i * 2,
    );
    const from: number = 200;
    let firstNeeded: number = 0;
    while (firstNeeded < stations.length && stations[firstNeeded]! < from)
      ++firstNeeded;
    const tailStations: number[] = stations.slice(Math.max(0, firstNeeded - 32));
    assert.ok(tailStations.length < stations.length);

    const resolver: IHumanConicLoftResolver = humanConicLoftResolver(family);
    const fullLoft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      stations,
      resolver,
    );
    const tailLoft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      tailStations,
      resolver,
    );
    assert.ok(fullLoft.chain !== null && tailLoft.chain !== null);

    for (const s of [200, 220, 228, 232, 236, 240]) {
      const fullReader: (phase: number) => number[] = humanCalibratedSection(
        AutoMovieCoreLoftPoint.sampler(fullLoft.chain, s),
      );
      const tailReader: (phase: number) => number[] = humanCalibratedSection(
        AutoMovieCoreLoftPoint.sampler(tailLoft.chain, s),
      );
      for (let j: number = 0; j < 24; ++j) {
        const phi: number = (2 * Math.PI * j) / 24;
        const a: number[] = fullReader(phi);
        const b: number[] = tailReader(phi);
        assert.ok(
          Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) <= 1e-12,
          `station ${s} phase ${j} mismatch`,
        );
      }
    }
  });
});

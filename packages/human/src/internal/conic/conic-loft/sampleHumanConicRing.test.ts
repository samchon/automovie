import { AutoMovieGeometryLoftPoint } from "@automovie/geometry";
import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieViewAxis,
  IAutoMovieViewLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConicLoftResolver } from "./IHumanConicLoftResolver";
import { humanConicLoftResolver } from "./humanConicLoftResolver";
import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import { sampleHumanConicRing } from "./sampleHumanConicRing";
import { sliceHumanDomedStations } from "./sliceHumanDomedStations";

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
        AutoMovieGeometryLoftPoint.sampler(chain, station),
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

  test("sliceHumanDomedStations certifies uniform and severely non-uniform knot spacings to <= 1e-12 mm and falls back when uncertified", (): void => {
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
    const topTip: IAutoMovieHumanConicLoft.ITip = {
      from: 228,
      tip: 244,
      centre: [4, 0],
      own: true,
    };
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
      tips: [null, topTip],
    };
    const resolver: IHumanConicLoftResolver = humanConicLoftResolver(family);

    function assertLoftParity(
      stations: number[],
      tailStations: number[],
      probes: readonly number[],
      label: string,
    ): void {
      const fullLoft: IAutoMovieViewLoft.IResult =
        AutoMovieHumanConicLoft.create(family, stations, resolver);
      const tailLoft: IAutoMovieViewLoft.IResult =
        AutoMovieHumanConicLoft.create(family, tailStations, resolver);
      assert.ok(
        fullLoft.chain !== null && tailLoft.chain !== null,
        `${label}: full=${fullLoft.chain !== null} tail=${tailLoft.chain !== null} fullDiag=${JSON.stringify(fullLoft.diagnostics)} tailDiag=${JSON.stringify(tailLoft.diagnostics)}`,
      );

      for (const s of probes) {
        const fullReader: (phase: number) => number[] = humanCalibratedSection(
          AutoMovieGeometryLoftPoint.sampler(fullLoft.chain, s),
        );
        const tailReader: (phase: number) => number[] = humanCalibratedSection(
          AutoMovieGeometryLoftPoint.sampler(tailLoft.chain, s),
        );
        for (let j: number = 0; j < 24; ++j) {
          const phi: number = (2 * Math.PI * j) / 24;
          const a: number[] = fullReader(phi);
          const b: number[] = tailReader(phi);
          assert.ok(
            Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) <= 1e-12,
            `${label} station ${s} phase ${j} mismatch`,
          );
        }
      }
    }

    // 1. Uniform spacing: slices the unused prefix while matching <= 1e-12 mm.
    const uniformStations: number[] = Array.from(
      { length: 121 },
      (_: unknown, i: number): number => i * 2,
    );
    const uniformTail: number[] = sliceHumanDomedStations(
      uniformStations,
      200,
      topTip,
    );
    assert.ok(uniformTail.length < uniformStations.length);
    assertLoftParity(
      uniformStations,
      uniformTail,
      [200, 220, 228, 232, 236, 240],
      "uniform",
    );

    // 2. Severely non-uniform spacing (48:1 step ratio: 12 mm coarse base,
    //    4 mm/1 mm transitions, 0.25 mm fine cluster right before `from`,
    //    and 4 mm coarse tail spans above `from`): expands lead-in beyond 32
    //    stations and still matches the full-length loft to <= 1e-12 mm.
    const nonUniform: number[] = [];
    for (let s: number = 0; s < 96; s += 12) nonUniform.push(s);
    for (let s: number = 96; s < 160; s += 4) nonUniform.push(s);
    for (let s: number = 160; s < 188; s += 1) nonUniform.push(s);
    for (let s: number = 188; s < 200; s += 0.25) nonUniform.push(s);
    for (let s: number = 200; s <= 240; s += 4) nonUniform.push(s);
    let firstAtFrom: number = 0;
    while (firstAtFrom < nonUniform.length && nonUniform[firstAtFrom]! < 200)
      ++firstAtFrom;
    const nonUniformTail: number[] = sliceHumanDomedStations(
      nonUniform,
      200,
      topTip,
    );
    const nonUniformLeadIn: number =
      nonUniformTail.length - (nonUniform.length - firstAtFrom);
    assert.ok(
      nonUniformTail.length < nonUniform.length,
      "long non-uniform prefix should still slice unused coarse base",
    );
    assert.ok(
      nonUniformLeadIn > 32,
      `non-uniform 48:1 step ratio should require > 32 lead-in knots, got ${nonUniformLeadIn}`,
    );
    assertLoftParity(
      nonUniform,
      nonUniformTail,
      [200, 212, 224, 228, 232, 236, 240],
      "non-uniform-48x",
    );

    // 3. Short non-uniform prefix (34 knots before `from`, which a fixed
    //    32-station cutoff would slice unsafely) where `<= 1e-18` cannot be
    //    certified: falls back conservatively to the full input array unchanged.
    const shortNonUniform: number[] = [];
    for (let s: number = 178; s < 188; s += 1) shortNonUniform.push(s);
    for (let s: number = 188; s < 200; s += 0.5) shortNonUniform.push(s);
    for (let s: number = 200; s <= 240; s += 4) shortNonUniform.push(s);
    const fallbackTail: number[] = sliceHumanDomedStations(
      shortNonUniform,
      200,
      topTip,
    );
    assert.strictEqual(
      fallbackTail,
      shortNonUniform,
      "uncertified short non-uniform prefix must fall back to full stations",
    );

    // 4. Simultaneous-certification guard: inserting a tiny 0.02 mm micro-gap
    //    inside the prefix where one coordinate's bound already passed must not
    //    be accepted as the cut boundary; the returned cut must simultaneously
    //    satisfy both linear and root bounds at the exact same index and match
    //    the full-length loft to <= 1e-12 mm.
    const withMicroGap: number[] = [];
    for (let s: number = 0; s < 140; s += 2) withMicroGap.push(s);
    withMicroGap.push(140, 140.02);
    for (let s: number = 142; s < 200; s += 1.5) withMicroGap.push(s);
    for (let s: number = 200; s <= 240; s += 4) withMicroGap.push(s);
    const microTail: number[] = sliceHumanDomedStations(
      withMicroGap,
      200,
      topTip,
    );
    assert.ok(microTail.length < withMicroGap.length);
    const microFirst: number = microTail[0]!;
    assert.ok(
      microFirst !== 140 && microFirst !== 140.02,
      `cut must not land directly on the 0.02 mm micro-gap (got ${microFirst})`,
    );
    assertLoftParity(
      withMicroGap,
      microTail,
      [200, 212, 224, 228, 232, 236, 240],
      "micro-gap-simultaneous",
    );

    // 5. Deterministic O(1) prefix-scaling work-count guard: extending the
    //    unused lower prefix 4x does not increase the retained slice length.
    const extendedUniform: number[] = Array.from(
      { length: 421 },
      (_: unknown, i: number): number => -600 + i * 2,
    );
    const extendedTail: number[] = sliceHumanDomedStations(
      extendedUniform,
      200,
      topTip,
    );
    assert.strictEqual(
      extendedTail.length,
      uniformTail.length,
      "retained slice length must remain O(1) as unused lower prefix grows 4x",
    );

    // 6. Open top (`top === null`) non-uniform sequence certifies linear bound
    //    and isolates caller mutations on the returned slice from input.
    const openTail: number[] = sliceHumanDomedStations(nonUniform, 200, null);
    assert.ok(openTail.length < nonUniform.length);
    assert.ok(openTail[0]! < 200);
    const savedInputStation: number = nonUniform[nonUniform.length - openTail.length]!;
    openTail[0] = -999;
    assert.strictEqual(
      nonUniform[nonUniform.length - openTail.length],
      savedInputStation,
      "mutating the returned sliced array must not mutate the input stations",
    );
  });
});

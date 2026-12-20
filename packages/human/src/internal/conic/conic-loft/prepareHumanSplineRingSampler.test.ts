import {
  AutoMovieGeometryLoftFrameSource,
  AutoMovieGeometryLoftSectionSource,
  AutoMovieGeometryLoftViewSource,
} from "@automovie/geometry";
import { AutoMovieCoreLoftPoint } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftChain,
  IAutoMovieLoftViewSource,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import type { IHumanSplineRingSampler } from "./IHumanSplineRingSampler";
import { prepareHumanSplineRingSampler } from "./prepareHumanSplineRingSampler";

/** Synthetic bent/rolled conic tube with a local relief window and top dome. */
function makeRelievedBentFamily(): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 20, 40, 60, 80];
  const radiusU: number[] = [20, 18, 17, 15, 12];
  const radiusV: number[] = [15, 14, 13, 12, 10];
  const values: number[][] = [
    radiusU,
    knots.map((): number => 0.35),
    knots.map((): number => -0.25),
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
  const rows: number = 6;
  const cols: number = 8;
  return {
    name: "synthetic.relieved",
    centres: [
      [0, 0, 0],
      [0, 40, 0],
      [10, 80, 6],
    ],
    halves: [12],
    up: [1, 0, 0],
    layout: AutoMovieHumanConicSection.limb(0),
    knots,
    values,
    roll: {
      knots,
      values: [0, 0.1, 0.2, 0.28, 0.35],
    },
    tips: [null, { from: 80, tip: 90, rings: 6 }],
    reliefs: [
      {
        name: "synthetic.bump",
        stations: { start: 35, end: 55 },
        phases: { start: -Math.PI, end: Math.PI },
        axis: [1, 0, 0],
        rows,
        columns: cols,
        heights: Array.from(
          { length: rows * cols },
          (_: unknown, idx: number): number => {
            const r: number = Math.floor(idx / cols);
            const c: number = idx % cols;
            if (r === 0 || r === rows - 1) return 0;
            return (
              1.4 *
              Math.sin((Math.PI * r) / (rows - 1)) *
              Math.cos((2 * Math.PI * c) / cols)
            );
          },
        ),
      },
    ],
  };
}

describe("prepareHumanSplineRingSampler", (): void => {
  test("matches AutoMovieCoreLoftPoint.sampler across plain, midpoint, relieved, dome, and strided refinement stations via direct view-source and lightweight 2-layer chain", (): void => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeRelievedBentFamily();
    const stations: number[] = [0, 10, 20, 30, 40, 50, 60, 70, 80];
    const part: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      family,
      stations,
    );
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      stations,
    );
    assert.ok(loft.chain !== null);
    const fullChain: IAutoMovieLoftChain = loft.chain;
    const directRes: IAutoMovieLoftViewSource.IResult | null =
      AutoMovieGeometryLoftViewSource.create(part);
    assert.ok(directRes !== null && directRes.success);
    const directSource: IAutoMovieLoftViewSource.ISource = directRes.value;

    // 1. Full chain + directSource fast path (covers wall + dome + relieved).
    const coarseCount: number = 48;
    const fineCount: number = 96;
    const coarseSampler: IHumanSplineRingSampler =
      prepareHumanSplineRingSampler(
        fullChain,
        coarseCount,
        directSource,
        part.axis,
      );
    const fineSampler: IHumanSplineRingSampler = prepareHumanSplineRingSampler(
      fullChain,
      fineCount,
      directSource,
      part.axis,
    );

    const probes: readonly number[] = [0, 15, 72.5, 45, 25, 84, 5, 65, 80, 35, 55];
    for (const s of probes) {
      const fastCoarse: Float64Array = coarseSampler.sample(s);
      const refAt: (phase: number) => AutoMovieVector3Tuple =
        humanCalibratedSection(AutoMovieCoreLoftPoint.sampler(fullChain, s));
      for (let j: number = 0; j < coarseCount; ++j) {
        const expected: AutoMovieVector3Tuple = refAt(
          (2 * Math.PI * j) / coarseCount,
        );
        const off: number = 3 * j;
        if (s === 45)
          for (let axis: number = 0; axis < 3; ++axis)
            assert.ok(
              Object.is(fastCoarse[off + axis], expected[axis]),
              `relief phase reduction changed coordinate ${axis} at ${j}`,
            );
        assert.ok(
          Math.hypot(
            fastCoarse[off]! - expected[0],
            fastCoarse[off + 1]! - expected[1],
            fastCoarse[off + 2]! - expected[2],
          ) <= 1e-12,
          `coarse mismatch at station=${s} phase=${j}`,
        );
      }

      const fastFine: Float64Array = fineSampler.sample(s, fastCoarse, 2);
      for (let j: number = 0; j < fineCount; ++j) {
        const expected: AutoMovieVector3Tuple = refAt(
          (2 * Math.PI * j) / fineCount,
        );
        const off: number = 3 * j;
        assert.ok(
          Math.hypot(
            fastFine[off]! - expected[0],
            fastFine[off + 1]! - expected[1],
            fastFine[off + 2]! - expected[2],
          ) <= 1e-12,
          `strided fine mismatch at station=${s} phase=${j}`,
        );
      }
    }

    // 2. Lightweight 2-layer view-source chain (no AutoMovieCoreViewLoft.create)
    //    matches the full loft across both un-relieved and relieved wall stations.
    const zeroCoef: number[] = new Array<number>(2 * part.order).fill(0);
    let lightChain: IAutoMovieLoftChain = {
      name: part.name,
      basis: "spline",
      order: part.order,
      rule: "polar",
      samples: part.samples,
      layers: [
        { y: 0, frame: part.axis.at(0), coefficients: zeroCoef, slopes: zeroCoef },
        { y: 80, frame: part.axis.at(80), coefficients: zeroCoef, slopes: zeroCoef },
      ],
      ...(part.reliefs === undefined ? {} : { reliefs: part.reliefs }),
    };
    lightChain = AutoMovieGeometryLoftFrameSource.retain(lightChain, part.axis);
    lightChain = AutoMovieGeometryLoftSectionSource.retain(lightChain, directSource);
    const lightSampler: IHumanSplineRingSampler = prepareHumanSplineRingSampler(
      lightChain,
      coarseCount,
      directSource,
      part.axis,
    );
    for (const s of [0, 15, 35, 45, 55, 72.5, 80]) {
      const lightRing: Float64Array = lightSampler.sample(s);
      const refAt: (phase: number) => AutoMovieVector3Tuple =
        humanCalibratedSection(AutoMovieCoreLoftPoint.sampler(fullChain, s));
      for (let j: number = 0; j < coarseCount; ++j) {
        const expected: AutoMovieVector3Tuple = refAt(
          (2 * Math.PI * j) / coarseCount,
        );
        const off: number = 3 * j;
        assert.ok(
          Math.hypot(
            lightRing[off]! - expected[0],
            lightRing[off + 1]! - expected[1],
            lightRing[off + 2]! - expected[2],
          ) <= 1e-12,
          `lightweight chain mismatch at station=${s} phase=${j}`,
        );
      }
    }
  });

  test("snapshots relief spans once at prepare time with zero chain.reliefs re-reads on un-relieved direct samples and bare spline chains", (): void => {
    const family: IAutoMovieHumanConicLoft.IFamily = makeRelievedBentFamily();
    const stations: number[] = [0, 20, 40, 60, 80];
    const part: IAutoMovieViewPart = AutoMovieHumanConicLoft.part(
      family,
      stations,
    );
    const loft: IAutoMovieViewLoft.IResult = AutoMovieHumanConicLoft.create(
      family,
      stations,
    );
    assert.ok(loft.chain !== null);
    const rawChain: IAutoMovieLoftChain = loft.chain;
    const directRes: IAutoMovieLoftViewSource.IResult | null =
      AutoMovieGeometryLoftViewSource.create(part);
    assert.ok(directRes !== null && directRes.success);

    let reliefPropReads: number = 0;
    let axisCalls: number = 0;
    const trackedChain: IAutoMovieLoftChain = new Proxy(rawChain, {
      get(target: IAutoMovieLoftChain, prop: string | symbol): unknown {
        if (prop === "reliefs") ++reliefPropReads;
        return Reflect.get(target, prop);
      },
    });
    const trackedAxis: IAutoMovieViewPart["axis"] = {
      ...part.axis,
      at: (s: number) => {
        ++axisCalls;
        return part.axis.at(s);
      },
    };

    const directSampler: IHumanSplineRingSampler =
      prepareHumanSplineRingSampler(
        trackedChain,
        64,
        directRes.value,
        trackedAxis,
      );
    assert.strictEqual(reliefPropReads, 1);
    reliefPropReads = 0;
    axisCalls = 0;

    // Sample 7 un-relieved wall stations in forward, reverse, and repeated orders:
    // direct path executes exactly 1 axis.at() per ring and 0 chain.reliefs re-reads.
    const unRelieved: readonly number[] = [5, 12.5, 25, 62.5, 75, 25, 5];
    for (const s of unRelieved) directSampler.sample(s);
    assert.strictEqual(
      reliefPropReads,
      0,
      "un-relieved direct sampling must not re-read chain.reliefs per ring",
    );
    assert.strictEqual(
      axisCalls,
      unRelieved.length,
      "direct fast path must invoke directAxis.at exactly once per un-relieved ring",
    );

    axisCalls = 0;
    for (const station of [40, 50, 45, 40]) directSampler.sample(station);
    assert.equal(axisCalls, 4);
    assert.equal(reliefPropReads, 0);

    // Bare spline chain (without section source): verify basis and order are read
    // once at prepare time with zero re-reads during sampling.
    const bareChain: IAutoMovieLoftChain = {
      name: rawChain.name,
      basis: rawChain.basis,
      order: rawChain.order,
      rule: rawChain.rule,
      samples: rawChain.samples,
      layers: rawChain.layers.map((layer: IAutoMovieLoftChain.ILayer) => ({
        y: layer.y,
        frame: layer.frame,
        coefficients: layer.coefficients,
        slopes: layer.slopes,
        ...(layer.curvatures === undefined
          ? {}
          : { curvatures: layer.curvatures }),
      })),
    };
    let basisReads: number = 0;
    let orderReads: number = 0;
    const trackedBare: IAutoMovieLoftChain = new Proxy(bareChain, {
      get(target: IAutoMovieLoftChain, prop: string | symbol): unknown {
        if (prop === "basis") ++basisReads;
        else if (prop === "order") ++orderReads;
        return Reflect.get(target, prop);
      },
    });
    const bareSampler: IHumanSplineRingSampler = prepareHumanSplineRingSampler(
      trackedBare,
      48,
    );
    assert.strictEqual(basisReads, 1);
    assert.strictEqual(orderReads, 1);
    basisReads = 0;
    orderReads = 0;
    for (const s of unRelieved) {
      const fast: Float64Array = bareSampler.sample(s);
      const refAt: (phase: number) => AutoMovieVector3Tuple =
        humanCalibratedSection(AutoMovieCoreLoftPoint.sampler(bareChain, s));
      for (let j: number = 0; j < 48; ++j) {
        const expected: AutoMovieVector3Tuple = refAt((2 * Math.PI * j) / 48);
        const off: number = 3 * j;
        assert.ok(
          Math.hypot(
            fast[off]! - expected[0],
            fast[off + 1]! - expected[1],
            fast[off + 2]! - expected[2],
          ) <= 1e-12,
          `bare spline mismatch at s=${s} j=${j}`,
        );
      }
    }
    assert.strictEqual(basisReads, 0);
    assert.strictEqual(orderReads, 0);
  });
});

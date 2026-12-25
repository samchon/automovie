import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewChain } from "../../../geometry/surface/AutoMovieGeometryViewChain";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";
import { ConstructionNativeContinuation as Made } from "../../test/engine/construction/ConstructionNativeContinuation";
import { CONTINUITY } from "./CONTINUITY";
import { create } from "./create";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieViewLoft } from "../../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";

// r(y) = 3 + y + y^2 about the y axis over stations 0, 0.5 and 1, order 64, 40 samples.
const part: IAutoMovieViewPart = Made.source("circle", 64, 40, 0);
const contracts = (result: IAutoMovieViewLoft.IResult): string[] => result.diagnostics.map((d) => d.contract);
const failed = (result: IAutoMovieViewLoft.IResult): void => {
  assert.equal(result.chain, null);
  assert.equal(result.surface, null);
  assert.deepEqual(result.continuity, CONTINUITY);
};

describe("create", () => {
  test("lofts a direct shoulder part into a C2 chain and surface at its stations", () => {
    const result: IAutoMovieViewLoft.IResult = create(part);
    assert.deepEqual(result.diagnostics, []);
    assert.notEqual(result.surface, null);
    assert.deepEqual(result.continuity, { phase: "C2", station: "C2" });
    assert.deepEqual(result.chains, []);
    assert.deepEqual(result.sections.map((s) => s.station), [0, 0.5, 1]);
    // Every quarter extent is the circle's radius 3 + y + y^2.
    for (const s of result.sections)
      s.section.box.extents.forEach((e: number): void => assert.ok(Math.abs(e - (3 + s.station + s.station * s.station)) < 1e-12, `${s.station}`));
    const chain: IAutoMovieLoftChain = result.chain!;
    assert.equal(chain.name, "circle");
    assert.equal(chain.basis, "spline");
    assert.equal(chain.rule, "polar");
    assert.equal(chain.order, 64);
    assert.equal(chain.samples, 40);
    assert.deepEqual(chain.layers.map((l) => l.y), [0, 0.5, 1]);
  });

  test("refuses an order that is not a multiple of 4 of at least 8", () => {
    for (const order of [4, 6, 10]) {
      const result: IAutoMovieViewLoft.IResult = create({ ...part, order });
      failed(result);
      assert.deepEqual(result.diagnostics, [
        { producer: "view.circle", level: 2, contract: "order", detail: `order ${order} is not a positive multiple of 4 of at least 8` },
      ]);
    }
  });

  test("refuses stations that do not rise", () => {
    for (const stations of [[0], [0, 1, 1]]) {
      const result: IAutoMovieViewLoft.IResult = create({ ...part, stations });
      failed(result);
      assert.deepEqual(contracts(result), ["stations"]);
      assert.match(result.diagnostics[0]!.detail, /are not at least two strictly increasing values$/);
    }
  });

  test("reports a refused direct outline under the view producer", () => {
    const single: IAutoMovieViewPart.IOutline = { knots: [part.front.positive.knots[0]!] };
    const result: IAutoMovieViewLoft.IResult = create({ ...part, front: { ...part.front, positive: single } });
    failed(result);
    assert.deepEqual(contracts(result), ["outline"]);
    assert.match(result.diagnostics[0]!.detail, /^front positive: /);
  });

  test("skips stations whose shoulders leave (0, 1) and refuses a chain of fewer than two", () => {
    const wide: IAutoMovieViewPart.IOutline = { knots: [0, 1].map((station: number) => ({ site: `s${station}`, station, value: 1.2 })) };
    const result: IAutoMovieViewLoft.IResult = create({ ...part, fullness: { kind: "shoulder", shoulder: wide } });
    failed(result);
    assert.deepEqual(contracts(result), ["shoulder", "shoulder", "shoulder", "stations"]);
    assert.equal(result.diagnostics[0]!.detail, "station 0 mm: shoulders [1.2, 1.2, 1.2, 1.2] outside (0, 1)");
    assert.equal(result.diagnostics[3]!.detail, "0 of 3 stations carry a section; a chain needs two");
    assert.deepEqual(result.sections, []);
  });

  test("carries the part's reliefs and declared ring phases on the chain", () => {
    const phases: number[] = Array.from({ length: 40 }, (_: unknown, k: number): number => (2 * Math.PI * k) / 40);
    const result: IAutoMovieViewLoft.IResult = create({ ...part, reliefs: [], phases });
    assert.deepEqual(result.diagnostics, []);
    assert.deepEqual(result.chain!.reliefs, []);
    assert.deepEqual(result.chain!.phases, phases);
  });

  test("refuses ring phases that are not samples phases rising within one turn", () => {
    const rising: number[] = Array.from({ length: 40 }, (_: unknown, k: number): number => (2 * Math.PI * k) / 40);
    for (const phases of [rising.slice(1), [...rising.slice(0, 39), rising[38]!], rising.map((p: number): number => p * 1.1)]) {
      const result: IAutoMovieViewLoft.IResult = create({ ...part, phases });
      failed(result);
      assert.deepEqual(contracts(result), ["ring phases"]);
      // The diagnosed sections stay for inspection.
      assert.equal(result.sections.length, 3);
    }
  });

  test("evaluates axis once per station with zero duplicate orientation calls and matches AutoMovieGeometryViewChain.radius bitwise", (): void => {
    let atCalls: number = 0;
    let jetCalls: number = 0;
    const baseJet: NonNullable<IAutoMovieViewAxis.IAxis["jet"]> = part.axis.jet!;
    const countedAxis: IAutoMovieViewAxis.IAxis = {
      at(station: number): ReturnType<IAutoMovieViewAxis.IAxis["at"]> {
        atCalls += 1;
        return part.axis.at(station);
      },
      jet(
        station: number,
        parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
      ): ReturnType<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>> {
        jetCalls += 1;
        return baseJet(station, parameter);
      },
    };
    const stations: readonly number[] = part.stations;
    const makeConst = (tag: string, value: number): IAutoMovieViewPart.IOutline => ({
      knots: stations.map(
        (station: number, i: number): IAutoMovieViewPart.IKnot => ({
          site: `${tag}.${i}`,
          station,
          value,
        }),
      ),
    });
    const splitPart: IAutoMovieViewPart = {
      ...part,
      axis: countedAxis,
      order: 16,
      fullness: {
        kind: "top",
        shoulders: [
          makeConst("sh0", 0.55),
          makeConst("sh1", 0.52),
          makeConst("sh2", 0.54),
          makeConst("sh3", 0.53),
        ],
        touch: [
          makeConst("t0", 0.08),
          makeConst("t1", -0.05),
          makeConst("t2", 0.04),
          makeConst("t3", -0.06),
        ],
      },
    };
    const loft: IAutoMovieViewLoft.IResult = create(splitPart);
    assert.deepEqual(loft.diagnostics, []);
    assert.ok(loft.chain !== null);
    // Axis has jet: each station is read once via axis.jet, retain reuses it, and middle=0.5 reuses layer[1].frameSource.jet.
    assert.equal(atCalls, 0);
    assert.equal(jetCalls, stations.length);
    assert.equal(loft.chains.length, stations.length);
    for (let sIdx: number = 0; sIdx < loft.chains.length; ++sIdx) {
      const st: IAutoMovieViewLoft.IChainStation = loft.chains[sIdx]!;
      const radius: (phi: number) => number = AutoMovieGeometryViewChain.radius(st.chain);
      const expectedPts: [number, number][] = Array.from(
        { length: splitPart.order },
        (_: unknown, m: number): [number, number] => {
          const phi: number = (2 * Math.PI * m) / splitPart.order;
          const r: number = radius(phi);
          return [r * cosBinary64(phi), r * sinBinary64(phi)];
        },
      );
      const expectedCoeffs: number[] =
        AutoMovieGeometrySplineCurve.interpolate(expectedPts);
      const actualCoeffs: readonly number[] = loft.chain.layers[sIdx]!.coefficients;
      assert.equal(actualCoeffs.length, expectedCoeffs.length);
      for (let k: number = 0; k < expectedCoeffs.length; ++k)
        assert.ok(Object.is(actualCoeffs[k], expectedCoeffs[k]));
    }

    // When middle=(first+last)/2 is not a declared station, orientation probes axis.jet once more (still 0 axis.at calls).
    atCalls = 0;
    jetCalls = 0;
    const unevenStations: readonly number[] = [0, 0.25, 1];
    const unevenPart: IAutoMovieViewPart = {
      ...splitPart,
      stations: [...unevenStations],
    };
    const unevenLoft: IAutoMovieViewLoft.IResult = create(unevenPart);
    assert.deepEqual(unevenLoft.diagnostics, []);
    assert.ok(unevenLoft.chain !== null);
    assert.equal(atCalls, 0);
    assert.equal(jetCalls, unevenStations.length + 1);
  });
});

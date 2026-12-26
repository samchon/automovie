import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ConstructionNativeContinuation as Made } from "../../test/engine/construction/ConstructionNativeContinuation";
import { CONTINUITY } from "./CONTINUITY";
import { create } from "./create";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieViewLoft } from "../../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";

const { cos, hypot, sin } = AutoMovieGeometryMath;

// r(y) = 3 + y + y^2 about the y axis over stations 0, 0.5 and 1, order 16, 40 samples.
const part: IAutoMovieViewPart = Made.source("circle", 16, 40, 0);
/** An outline that keeps one value over the part's stations. */
const constant = (value: number): IAutoMovieViewPart.IOutline => ({
  knots: part.stations.map((station: number): IAutoMovieViewPart.IKnot => ({ site: `s${station}`, station, value })),
});
/** The points of a uniform periodic cubic B-spline at its knots, (P[k - 1] + 4 P[k] + P[k + 1]) / 6. */
const controlPoints = (coefficients: readonly number[]): [number, number][] => {
  const count: number = coefficients.length / 2;
  const at = (offset: number, k: number): number =>
    (coefficients[offset + ((k + count - 1) % count)]! + 4 * coefficients[offset + k]! + coefficients[offset + ((k + 1) % count)]!) / 6;
  return Array.from({ length: count }, (_: unknown, k: number): [number, number] => [at(0, k), at(count, k)]);
};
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
    assert.deepEqual(chain.layers.map((l) => l.y), [0, 0.5, 1]);
    for (const { y, coefficients } of chain.layers)
      controlPoints(coefficients).forEach(([u, v], k: number, { length }): void => {
        const phi: number = (2 * Math.PI * k) / length;
        const radius: number = 3 + y + y * y;
        assert.ok(hypot(u - radius * cos(phi), v - radius * sin(phi)) < 1e-12, `${y}/${k}: ${u}, ${v}`);
      });
  });

  test("lofts a part with displaced guides through its four elliptic quarters", () => {
    // The guides stand at (3, 0.08), (-0.05, 2), (-4, 0.04) and (-0.06, -1.5), each with the box side as
    // its tangent. A shoulder of sqrt(2) - 1 joins two of them by a quarter of the ellipse whose centre is
    // level with both, so its half axes run from there to the two sides.
    const shoulder: IAutoMovieViewPart.IOutline = constant(Math.SQRT2 - 1);
    const result: IAutoMovieViewLoft.IResult = create({
      ...part,
      front: { positive: constant(3), negative: constant(-4) },
      side: { positive: constant(2), negative: constant(-1.5) },
      fullness: {
        kind: "top",
        shoulders: [shoulder, shoulder, shoulder, shoulder],
        touch: [constant(0.08), constant(-0.05), constant(0.04), constant(-0.06)],
      },
    });
    assert.deepEqual(result.diagnostics, []);
    assert.equal(result.chains.length, 3);
    const quarters: readonly { center: [number, number]; ends: [number, number] }[] = [
      { center: [-0.05, 0.08], ends: [3, 2] },
      { center: [-0.05, 0.04], ends: [-4, 2] },
      { center: [-0.06, 0.04], ends: [-4, -1.5] },
      { center: [-0.06, 0.08], ends: [3, -1.5] },
    ];
    for (const { y, coefficients } of result.chain!.layers)
      controlPoints(coefficients).forEach(([u, v], k: number, { length }): void => {
        const phi: number = (2 * Math.PI * k) / length;
        assert.ok(Math.abs(u * sin(phi) - v * cos(phi)) < 1e-12 && u * cos(phi) + v * sin(phi) > 0, `${y}/${k}: phase`);
        // Shares of the two half axes; both are positive only in the quarter's own part of the plane.
        const [a, b]: [number, number] = quarters
          .map(({ center, ends }): [number, number] => [(u - center[0]) / (ends[0] - center[0]), (v - center[1]) / (ends[1] - center[1])])
          .find((shares): boolean => shares.every((share: number): boolean => share >= 0))!;
        assert.ok(Math.abs(hypot(a, b) - 1) < 1e-12, `${y}/${k}: ${a}, ${b}`);
      });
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

  test("reads the axis once per station, and once more where the middle is not a station", (): void => {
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
    const shoulder: IAutoMovieViewPart.IOutline = constant(0.5);
    const touch: IAutoMovieViewPart.IOutline = constant(0.1);
    // The jet of the middle station also gives the orientation of the whole loft.
    for (const [stations, reads] of [[[0, 0.5, 1], 3], [[0, 0.25, 1], 4]] as const) {
      atCalls = 0;
      jetCalls = 0;
      const loft: IAutoMovieViewLoft.IResult = create({
        ...part,
        axis: countedAxis,
        stations: [...stations],
        fullness: { kind: "top", shoulders: [shoulder, shoulder, shoulder, shoulder], touch: [touch, touch, touch, touch] },
      });
      assert.deepEqual(loft.diagnostics, []);
      assert.ok(loft.chain !== null);
      assert.deepEqual([atCalls, jetCalls], [0, reads]);
    }
  });
});

import * as AutoMovieGeometryLoftCapSourceOperations from "../../../operations/AutoMovieGeometryLoftCapSourceOperations";
import { AutoMovieGeometryViewAxis } from "../../../geometry/surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewSection } from "../../../geometry/surface/AutoMovieGeometryViewSection";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewLoft } from "../../../geometry/loft/AutoMovieGeometryViewLoft";

import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionSource } from "../../../geometry/loft/IAutoMovieLoftSectionSource";
import type { IAutoMovieViewLoft } from "../../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";

const check = AutoMovieGeometryLoftCapSourceOperations.check;
const retain = AutoMovieGeometryLoftCapSourceOperations.retain;

const axis: IAutoMovieViewPart["axis"] = { at: () => ({ origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }) };

const chain: IAutoMovieLoftChain = {
  name: "column",
  order: 4,
  rule: "polar",
  samples: 4,
  layers: [
    { y: 0, coefficients: [], slopes: [] },
    { y: 10, coefficients: [], slopes: [] },
  ],
  pole: { end: "top", point: [0, 12, 0] },
};

describe("retain", () => {
  test("returns a chain without a native source unchanged", () => {
    assert.equal(requireGeometryValue(retain(chain, axis)), chain);
  });

  test("copies a poleless native chain without inventing a cap source", () => {
    const native: IAutoMovieLoftChain = {
      ...chain,
      pole: undefined,
      nativeSource: { data: { domain: [-2, 12] } } as unknown as IAutoMovieLoftSectionSource.ISource,
    };
    const copy: IAutoMovieLoftChain = requireGeometryValue(retain(native, axis));
    assert.notEqual(copy, native);
    assert.deepEqual(copy, native);
  });

  test("serializes nativeSource.data once across both poles while direct check still detects mutation", (): void => {
    const stations: number[] = [0, 10, 20, 30];
    const outline = (
      tag: string,
      sign: 1 | -1,
    ): IAutoMovieViewPart.IOutline => ({
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `${tag}.${i}`,
          station,
          value: sign * (station === 0 || station === 30 ? 0 : 12),
        }),
      ),
    });
    const shoulder: IAutoMovieViewPart.IOutline = {
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `s.${i}`,
          station,
          value: AutoMovieGeometryViewSection.ELLIPSE,
        }),
      ),
    };
    const part: IAutoMovieViewPart = {
      name: "capsule",
      axis: AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 1, 0]),
      stations,
      pole: "both",
      front: { positive: outline("fp", 1), negative: outline("fn", -1) },
      side: { positive: outline("sp", 1), negative: outline("sn", -1) },
      fullness: { kind: "shoulder", shoulder },
      order: 12,
      samples: 24,
    };
    const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(part);
    assert.ok(loft.chain !== null);
    assert.ok(loft.chain.pole !== undefined && loft.chain.opposite !== undefined);
    assert.ok(loft.chain.nativeSource !== undefined);

    const rawData: IAutoMovieLoftSectionSource.ISource["data"] =
      loft.chain.nativeSource.data;
    let stringifyReads: number = 0;
    const watchedData: IAutoMovieLoftSectionSource.ISource["data"] =
      new Proxy(rawData, {
        get(
          target: IAutoMovieLoftSectionSource.ISource["data"],
          prop: string | symbol,
          receiver: unknown,
        ): unknown {
          if (prop === "toJSON") stringifyReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      });
    const stripped: IAutoMovieLoftChain = {
      ...loft.chain,
      pole: { end: loft.chain.pole.end, point: [...loft.chain.pole.point] },
      opposite: {
        end: loft.chain.opposite.end,
        point: [...loft.chain.opposite.point],
      },
      nativeSource: { ...loft.chain.nativeSource, data: watchedData },
    };
    const retained: IAutoMovieLoftChain = requireGeometryValue(
      retain(stripped, part.axis),
    );
    assert.equal(stringifyReads, 1);
    assert.equal(
      retained.pole?.source?.scalar,
      retained.opposite?.source?.scalar,
    );
    assert.equal(check(retained, retained.pole!).success, true);

    const mutated: IAutoMovieLoftChain = {
      ...retained,
      nativeSource: {
        ...retained.nativeSource!,
        data: {
          ...rawData,
          domain: [rawData.domain[0], rawData.domain[1] + 1],
        },
      },
    };
    assert.equal(check(mutated, mutated.pole!).success, false);
  });
});

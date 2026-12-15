import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieLoftChain,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { AutoMovieCoreViewAxis } from "../../../geometry/AutoMovieCoreViewAxis";
import { AutoMovieCoreViewLoft } from "../../../geometry/AutoMovieCoreViewLoft";
import { AutoMovieCoreViewSection } from "../../../geometry/AutoMovieCoreViewSection";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import type { Ring } from "./Ring";
import { bisect } from "./bisect";

/**
 * A first-harmonic circle chain on unframed layers: the bottom radius 10 mm
 * rises at 1 mm/mm and the top radius 10 mm is flat, so the cubic Hermite
 * radius is 10 + 10 (u³ - 2u² + u) along u = y / 10.
 */
function bulge(): IAutoMovieLoftChain {
  return {
    name: "bulge",
    order: 1,
    rule: "polar",
    samples: 8,
    layers: [
      { y: 0, coefficients: [0, 10, 0, 0, 0, 10], slopes: [0, 1, 0, 0, 0, 1] },
      { y: 10, coefficients: [0, 10, 0, 0, 0, 10], slopes: [0, 0, 0, 0, 0, 0] },
    ],
  };
}

describe("bisect", () => {
  test("keeps only the interval ends and interior layers under an infinite tolerance", () => {
    const chain: IAutoMovieLoftChain = bulge();
    chain.layers.splice(1, 0, {
      y: 4,
      coefficients: [0, 10, 0, 0, 0, 10],
      slopes: [0, 0, 0, 0, 0, 0],
    });
    assert.deepEqual(requireGeometryValue(bisect(chain, 0, 10, Infinity)), [0, 4, 10]);
    assert.deepEqual(requireGeometryValue(bisect(chain, 2, 10, Infinity)), [2, 4, 10]);
  });

  test("halves every interval down to its depth when nothing is tolerated", () => {
    assert.deepEqual(requireGeometryValue(bisect(bulge(), 0, 10, -1, 2)), [0, 2.5, 5, 7.5, 10]);
    assert.deepEqual(requireGeometryValue(bisect(bulge(), 0, 10, -1, 0)), [0, 10]);
  });

  test("splits only where the midpoint misses the chord by more than the tolerance", () => {
    // Midpoint misses: 1.25 mm on [0, 10], 0.78125 on [0, 5] and 0.15625 on [5, 10].
    assert.deepEqual(requireGeometryValue(bisect(bulge(), 0, 10, 2)), [0, 10]);
    assert.deepEqual(requireGeometryValue(bisect(bulge(), 0, 10, 1)), [0, 5, 10]);
    assert.deepEqual(requireGeometryValue(bisect(bulge(), 0, 10, 0.5)), [0, 2.5, 5, 10]);
  });

  test("evaluates each probed station once on D0 with zero axis.jet calls", (): void => {
    const rawAxis: IAutoMovieViewAxis.IAxis = AutoMovieCoreViewAxis.straight(
      [0, 0, 0],
      [0, 1, 0],
      [1, 0, 0],
    );
    let atCalls: number = 0;
    let jetCalls: number = 0;
    const countedAxis: IAutoMovieViewAxis.IAxis = {
      at(station: number): ReturnType<IAutoMovieViewAxis.IAxis["at"]> {
        atCalls += 1;
        return rawAxis.at(station);
      },
      jet(
        station: number,
        parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
      ): IAutoMovieViewAxisJet.IJet | null {
        jetCalls += 1;
        return rawAxis.jet!(station, parameter);
      },
    };
    const stations: number[] = [0, 50, 100];
    const outlineOf = (
      tag: string,
      vals: readonly [number, number, number],
    ): IAutoMovieViewPart.IOutline => ({
      knots: stations.map(
        (station: number, i: number): IAutoMovieViewPart.IKnot => ({
          site: `${tag}.${i}`,
          station,
          value: vals[i]!,
        }),
      ),
    });
    const loft: IAutoMovieViewLoft.IResult = AutoMovieCoreViewLoft.create({
      name: "bisect.workcount",
      axis: countedAxis,
      stations,
      front: {
        positive: outlineOf("fp", [10, 14, 10]),
        negative: outlineOf("fn", [-10, -14, -10]),
      },
      side: {
        positive: outlineOf("sp", [10, 12, 10]),
        negative: outlineOf("sn", [-10, -12, -10]),
      },
      fullness: {
        kind: "shoulder",
        shoulder: outlineOf("s", [
          AutoMovieCoreViewSection.ELLIPSE,
          AutoMovieCoreViewSection.ELLIPSE,
          AutoMovieCoreViewSection.ELLIPSE,
        ]),
      },
      order: 12,
      samples: 24,
    });
    assert.ok(loft.chain !== null);
    atCalls = 0;
    jetCalls = 0;
    const rings: Map<number, Ring> = new Map();
    const out: number[] = requireGeometryValue(
      bisect(loft.chain, 0, 100, 0.25, 4, rings),
    );
    assert.ok(out.length >= 3);
    assert.equal(atCalls, rings.size);
    assert.equal(jetCalls, 0);
  });
});

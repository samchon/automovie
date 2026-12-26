import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftPhaseReading } from "../../../geometry/loft/IAutoMovieLoftPhaseReading";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { create } from "../../curve/engineViewOutline/create";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { requireLoftSample } from "../../test/engine/geometry/requireLoftSample";
import type { ISectionJet1 } from "../engineLoftSectionNative/ISectionJet1";
import { jet } from "./jet";
import { jet1 } from "./jet1";
import { phase } from "./phase";
import { point } from "./point";

const line = (from: number, to: number): IAutoMovieViewOutline.IOutline =>
  requireGeometryValue(create({
    knots: [
      { site: "low", station: 0, value: from },
      { site: "high", station: 10, value: to },
    ],
  }));

/**
 * A cone of radius 5 - s / 2 that closes at station 10. Its last layer stands
 * at 8, and its axis leans by x = s / 2 while the sections stay level.
 */
function cone(tip: AutoMovieVector3Tuple = [5, 10, 0]): IAutoMovieLoftChain {
  const level = { u: [1, 0, 0] as AutoMovieVector3Tuple, v: [0, 0, 1] as AutoMovieVector3Tuple };
  const still = { u: [0, 0, 0] as AutoMovieVector3Tuple, v: [0, 0, 0] as AutoMovieVector3Tuple };
  return {
    name: "cone",
    basis: "spline",
    order: 4,
    rule: "polar",
    samples: 4,
    layers: [0, 8].map((y) => ({ y, coefficients: [], slopes: [] })),
    nativeSource: {
      kind: "view",
      rows: [],
      data: {
        kind: "view",
        extents: [line(5, 0), line(5, 0), line(-5, 0), line(-5, 0)],
        // The shoulder of an ellipse, so equal extents give a circle.
        fullness: { kind: "shoulder", owner: line(Math.SQRT2 - 1, Math.SQRT2 - 1), departures: null },
        domain: [0, 10],
        caps: [],
      },
    },
    pole: {
      end: "top",
      point: tip,
      source: {
        station: 10,
        adjacent: 8,
        point: tip,
        boundary: "",
        scalar: "",
        axis: {
          at: (s) => ({ origin: [s / 2, s, 0], ...level }),
          jet: (s) => ({
            value: { origin: [s / 2, s, 0], ...level },
            first: { origin: [0.5, 1, 0], ...still },
            second: { origin: [0, 0, 0], ...still },
          }),
        },
      },
    },
  };
}

describe("point, phase, jet1 and jet of a cap", () => {
  test("read the circle of a cone between its last layer and its tip", () => {
    // At station 9 the radius is 0.5 and shrinks by 0.5, and the axis stands at (4.5, 9, 0).
    for (const phi of [0.3, 2.2, 4.4]) {
      const [c, s] = [AutoMovieGeometryMath.cos(phi) / 2, AutoMovieGeometryMath.sin(phi) / 2];
      near(requireLoftSample(point(cone(), 9), phi), [4.5 + c, 9, s]);
      const turning: IAutoMovieLoftPhaseReading = requireLoftSample(phase(cone(), 9), phi);
      near(turning.p, [4.5 + c, 9, s]);
      near(turning.t, [-s, 0, c]);

      const full = requireGeometryValue(jet(cone(), 9))!;
      const local: IAutoMovieLoftSectionJet = requireGeometryValue(full.native(phi));
      near(local.p, [c, s]);
      near(local.s, [-c, -s]);
      near(local.ss, [0, 0]);
      near(local.t, [-s, c]);
      near(local.tt, [-c, -s]);
      near(local.st, [s, -c]);
      const frames: number[][] = [
        [4.5, 9, 0, 1, 0, 0, 0, 0, 1],
        [0.5, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 0],
      ];
      assert.deepEqual(full.f, frames);

      const less = requireGeometryValue(jet1(cone(), 9))!;
      const first: ISectionJet1 = requireGeometryValue(less.native1(phi));
      near(first.p, [c, s]);
      near(first.s, [-c, -s]);
      near(first.t, [-s, c]);
      assert.deepEqual(less.f, frames.slice(0, 2));
    }
  });

  test("read the tip as one point, which has no jet", () => {
    for (const phi of [0.3, 4.4]) {
      near(requireLoftSample(point(cone(), 10), phi), [5, 10, 0]);
      const turning: IAutoMovieLoftPhaseReading = requireLoftSample(phase(cone(), 10), phi);
      near(turning.p, [5, 10, 0]);
      near(turning.t, [0, 0, 0]);
    }
    for (const read of [jet, jet1])
      assert.match(readGeometryRefusal(read(cone(), 10)), /no regular physical2 chart/);
  });

  test("refuse a tip that does not stand on the axis", () => {
    for (const read of [point, phase])
      assert.match(readGeometryRefusal(read(cone([5, 10, 1]), 10)), /differs from its actual collapsed source/);
  });

  test("own no station within the layers", () => {
    for (const read of [point, phase, jet, jet1])
      assert.deepEqual(read(cone(), 5), { success: true, value: null });
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  expected.forEach((x, i) => assert.ok(Math.abs(actual[i]! - x) <= 1e-12, `${i}: ${actual[i]} vs ${x}`));
}

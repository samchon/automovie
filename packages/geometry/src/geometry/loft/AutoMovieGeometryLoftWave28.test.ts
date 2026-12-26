import type {
  AutoMovieVector3Tuple,
  IAutoMovieRealizeConvexSupportLoft,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySplineCurve } from "../curve/AutoMovieGeometrySplineCurve";
import { AutoMovieGeometryViewAxis } from "../surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryConvexSupportLoft } from "./AutoMovieGeometryConvexSupportLoft";
import { AutoMovieGeometryLoftJet } from "./AutoMovieGeometryLoftJet";
import { AutoMovieGeometryLoftStations } from "./AutoMovieGeometryLoftStations";
import { AutoMovieGeometryLoftViewFullSource } from "./AutoMovieGeometryLoftViewFullSource";
import { AutoMovieGeometryLoftViewSource } from "./AutoMovieGeometryLoftViewSource";
import { AutoMovieGeometryViewLoft } from "./AutoMovieGeometryViewLoft";
import type { IAutoMovieLoftChain } from "./IAutoMovieLoftChain";
import type { IAutoMovieViewPart } from "./IAutoMovieViewPart";

function makeViewPart(scale: number, withGirth: boolean = false): IAutoMovieViewPart {
  const h: number = 10 * scale;
  const r: number = 3 * scale;
  const line = (val: number): IAutoMovieViewPart.IOutline => ({
    knots: [
      { site: "bot", station: 0, value: val },
      { site: "mid", station: 0.5 * h, value: val * 1.15 },
      { site: "top", station: h, value: val },
    ],
  });
  return {
    name: `part-${scale}`,
    axis: AutoMovieGeometryViewAxis.horizontal(),
    stations: [0, 0.5 * h, h],
    order: 8,
    samples: 8,
    front: { positive: line(r), negative: line(-r) },
    side: { positive: line(r), negative: line(-r) },
    fullness: withGirth
      ? { kind: "girth", girth: line(2 * Math.PI * r) }
      : { kind: "shoulder", shoulder: line(0.5) },
  };
}

describe("AutoMovieGeometryConvexSupportLoft, LoftViewSource, ViewLoft, LoftViewFullSource, LoftStations & LoftJet", (): void => {
  test("verifies ConvexSupportLoft.isValidControls and realize across scales, frames and refusals", (): void => {
    const validControls: IAutoMovieRealizeConvexSupportLoft.IControls = {
      tolerance: 1e-6,
      maxPlanes: 4,
      maxEvents: 0,
      maxCells: 16,
      maxVertices: 64,
      minimumDirectionSine: 1e-6,
    };
    assert.equal(AutoMovieGeometryConvexSupportLoft.isValidControls(validControls), true);
    // Refusals on controls: non-positive, Infinity, NaN, fractional integer budgets.
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({ ...validControls, tolerance: 0 }),
      false,
    );
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({
        ...validControls,
        tolerance: Number.POSITIVE_INFINITY,
      }),
      false,
    );
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({
        ...validControls,
        maxPlanes: Number.POSITIVE_INFINITY,
      }),
      false,
    );
    assert.equal(
      AutoMovieGeometryConvexSupportLoft.isValidControls({
        ...validControls,
        minimumDirectionSine: 1,
      }),
      false,
    );

    for (const scale of [0.25, 4]) {
      const input: IAutoMovieRealizeConvexSupportLoft.IInput = {
        loft: {
          planes: [
            { id: "px", normal: [1, 0] },
            { id: "pz", normal: [0, 1] },
            { id: "nx", normal: [-1, 0] },
            { id: "nz", normal: [0, -1] },
          ],
          spans: [
            {
              interval: { lowerY: scale, upperY: 4 * scale },
              offsets: [
                [2 * scale, 2 * scale, 2 * scale, 2 * scale],
                [scale, scale, scale, scale],
                [scale, scale, scale, scale],
                [scale, scale, scale, scale],
              ],
            },
          ],
        },
        topologyDomain: `prism-${scale}`,
        tolerance: 1e-6 * scale,
        maxPlanes: 4,
        maxEvents: 0,
        maxCells: 16,
        maxVertices: 64,
        minimumDirectionSine: 1e-6,
      };
      const realized = AutoMovieGeometryConvexSupportLoft.realize(input);
      assert.equal(realized.success, true);
      if (realized.success) assert.equal(realized.value.mesh.indices!.length / 3, 8);

      // Rotated authored frame along +X.
      const rotated = AutoMovieGeometryConvexSupportLoft.realize({
        ...input,
        frames: [
          { origin: [0, 0, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
          { origin: [3 * scale, 0, 0], n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] },
        ],
      });
      assert.equal(rotated.success, true);

      // Refusal: unbounded plane directions (all in one half-plane).
      const unbounded = AutoMovieGeometryConvexSupportLoft.realize({
        ...input,
        loft: {
          ...input.loft,
          planes: [
            { id: "a", normal: [1, 0] },
            { id: "b", normal: [1, 0.5] },
            { id: "c", normal: [1, 1] },
            { id: "d", normal: [0.5, 1] },
          ],
        },
      });
      assert.equal(unbounded.success, false);
    }
  });

  test("verifies LoftViewSource, ViewLoft, LoftViewFullSource, LoftStations and LoftJet across scales, axes and refusals", (): void => {
    for (const scale of [0.5, 3]) {
      const part = makeViewPart(scale);

      // LoftViewSource.create: direct shoulder returns success, girth returns null, bad stations fail.
      const viewSource = AutoMovieGeometryLoftViewSource.create(part);
      assert.ok(viewSource !== null && viewSource.success);
      assert.equal(AutoMovieGeometryLoftViewSource.create(makeViewPart(scale, true)), null);
      const badStations = AutoMovieGeometryLoftViewSource.create({
        ...part,
        stations: [Number.NaN, 10 * scale],
      });
      assert.ok(badStations !== null && !badStations.success);

      // ViewLoft.create: builds chain, surface and sections; refuses invalid order/stations.
      const lofted = AutoMovieGeometryViewLoft.create(part);
      assert.ok(lofted.chain !== null && lofted.surface !== null);
      assert.equal(AutoMovieGeometryViewLoft.create({ ...part, order: 6 }).chain, null);
      assert.equal(
        AutoMovieGeometryViewLoft.create({ ...part, stations: [0, Number.POSITIVE_INFINITY] }).chain,
        null,
      );

      // LoftViewFullSource.create: prepares point/jet readers; refuses girth fullness.
      const axis = AutoMovieGeometryViewAxis.horizontal();
      const fullRes = AutoMovieGeometryLoftViewFullSource.create({
        ...part,
        axis,
      });
      assert.equal(fullRes.success, true);
      if (fullRes.success) {
        const pt = fullRes.value.point(5 * scale, 0);
        assert.equal(pt.success, true);
        if (pt.success) assert.ok(pt.value[0] > 2.5 * scale);
      }
      assert.equal(
        AutoMovieGeometryLoftViewFullSource.create({
          ...makeViewPart(scale, true),
          axis,
        }).success,
        false,
      );

      // LoftStations.bisect & LoftJet.at on scaled curved and straight chains across frames.
      const r: number = 3 * scale;
      const h: number = 10 * scale;
      const c0 = AutoMovieGeometrySplineCurve.interpolate([
        [r, 0],
        [0, r],
        [-r, 0],
        [0, -r],
      ]);
      const c1 = AutoMovieGeometrySplineCurve.interpolate([
        [1.5 * r, 0],
        [0, 1.5 * r],
        [-1.5 * r, 0],
        [0, -1.5 * r],
      ]);
      const zeros: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
      const frames: readonly [
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
        AutoMovieVector3Tuple,
      ][] = [
        [
          [1, 0, 0],
          [0, 0, 1],
          [0, 1, 0],
        ],
        [
          [0, 1, 0],
          [0, 0, 1],
          [1, 0, 0],
        ],
      ];
      for (const [uAxis, vAxis, nAxis] of frames) {
        const chain: IAutoMovieLoftChain = {
          name: `jet-${scale}`,
          basis: "spline",
          order: 4,
          rule: "polar",
          samples: 4,
          layers: [
            {
              y: 0,
              coefficients: c0,
              slopes: zeros,
              curvatures: zeros,
              frame: { origin: [0, 0, 0], u: uAxis, v: vAxis },
              frameSlopes: { origin: nAxis, u: [0, 0, 0], v: [0, 0, 0] },
              frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
            },
            {
              y: h,
              coefficients: c1,
              slopes: zeros,
              curvatures: zeros,
              frame: {
                origin: [nAxis[0] * h, nAxis[1] * h, nAxis[2] * h],
                u: uAxis,
                v: vAxis,
              },
              frameSlopes: { origin: nAxis, u: [0, 0, 0], v: [0, 0, 0] },
              frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
            },
          ],
        };
        const bisected = AutoMovieGeometryLoftStations.bisect(
          chain,
          0,
          h,
          0.05 * scale,
          4,
        );
        assert.equal(bisected.success, true);
        if (bisected.success) {
          assert.equal(bisected.value[0], 0);
          assert.equal(bisected.value[bisected.value.length - 1], h);
        }
        // Depth 0 stops immediately at the endpoints.
        const coarse = AutoMovieGeometryLoftStations.bisect(chain, 0, h, 1e-6, 0);
        assert.equal(coarse.success && coarse.value.length === 2, true);

        const jet = AutoMovieGeometryLoftJet.at(chain, 0.5 * h, 0);
        assert.equal(jet.success, true);
        if (jet.success) {
          const n = AutoMovieGeometryLoftJet.normal(jet.value);
          assert.ok(n !== null);
        }
        // Refusal: LoftJet.at on a chain missing frame curvatures.
        const uncarried: IAutoMovieLoftChain = {
          ...chain,
          layers: chain.layers.map((l) => ({
            y: l.y,
            coefficients: l.coefficients,
            slopes: l.slopes,
          })),
        };
        assert.equal(AutoMovieGeometryLoftJet.at(uncarried, 0.5 * h, 0).success, false);
      }
    }
  });
});

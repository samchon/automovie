import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySplineCurve } from "../curve/AutoMovieGeometrySplineCurve";
import type { IAutoMovieLoftChain } from "../loft/IAutoMovieLoftChain";
import { AutoMovieGeometrySolidBlend } from "./AutoMovieGeometrySolidBlend";
import { AutoMovieGeometrySolidBlendChain } from "./AutoMovieGeometrySolidBlendChain";
import { AutoMovieGeometrySolidChain } from "./AutoMovieGeometrySolidChain";
import { AutoMovieGeometrySolidMerge } from "./AutoMovieGeometrySolidMerge";
import { AutoMovieGeometrySolidVector } from "./AutoMovieGeometrySolidVector";
import type { IAutoMovieBlendCrossJet } from "./IAutoMovieBlendCrossJet";
import type { IAutoMovieSolidBlendChain } from "./IAutoMovieSolidBlendChain";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

function makeCylindricalChain(
  name: string,
  radius: number,
  height: number,
  withCurvatures: boolean,
  orientation?: 1 | -1,
): IAutoMovieLoftChain {
  const coeffs: number[] = AutoMovieGeometrySplineCurve.interpolate([
    [radius, 0],
    [0, radius],
    [-radius, 0],
    [0, -radius],
  ]);
  const zeros: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
  return {
    name,
    basis: "spline",
    order: 4,
    rule: "polar",
    samples: 4,
    ...(orientation === undefined ? {} : { orientation }),
    layers: [
      {
        y: 0,
        coefficients: coeffs,
        slopes: zeros,
        ...(withCurvatures ? { curvatures: zeros } : {}),
      },
      {
        y: height,
        coefficients: coeffs,
        slopes: zeros,
        ...(withCurvatures ? { curvatures: zeros } : {}),
      },
    ],
  };
}

function makeRotatedCylinderSurface(
  name: string,
  radius: number,
  domain: [number, number],
  axisA: AutoMovieVector3Tuple,
  axisB: AutoMovieVector3Tuple,
  axisC: AutoMovieVector3Tuple,
  orientation: 1 | -1,
): IAutoMovieSolidSurface {
  return {
    name,
    period: 2 * Math.PI,
    domain,
    orientation,
    jet: (u: number, v: number) => {
      const c: number = AutoMovieGeometryMath.cos(v);
      const s: number = AutoMovieGeometryMath.sin(v);
      const p: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
        [u, axisA],
        [radius * c, axisB],
        [radius * s, axisC],
      ]);
      const dv: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
        [-radius * s, axisB],
        [radius * c, axisC],
      ]);
      const dvv: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine([
        [-radius * c, axisB],
        [-radius * s, axisC],
      ]);
      return {
        success: true,
        value: {
          p,
          u: axisA,
          v: dv,
          uu: [0, 0, 0],
          uv: [0, 0, 0],
          vv: dvv,
        },
      };
    },
  };
}

describe("AutoMovieGeometrySolidBlend, SolidChain & SolidBlendChain", (): void => {
  test("verifies SolidBlend.basis and SolidBlend.jet across scales and 3D frames", (): void => {
    for (const t of [0, 0.25, 0.5, 1, 1.25]) {
      const b: number[][] = AutoMovieGeometrySolidBlend.basis(t);
      assert.equal(b.length, 3);
      assert.equal(b[0]!.length, 6);
      assert.ok(Math.abs(b[0]![0]! + b[0]![5]! - 1) <= 1e-12);
      assert.ok(Math.abs(b[1]![0]! + b[1]![5]!) <= 1e-12);
    }
    const b0 = AutoMovieGeometrySolidBlend.basis(0);
    assert.deepEqual(b0[0], [1, 0, 0, 0, 0, 0]);
    assert.deepEqual(b0[1], [0, 1, 0, 0, 0, 0]);
    assert.deepEqual(b0[2], [0, 0, 1, 0, 0, 0]);
    const b1 = AutoMovieGeometrySolidBlend.basis(1);
    assert.deepEqual(b1[0], [0, 0, 0, 0, 0, 1]);
    assert.deepEqual(b1[1], [0, 0, 0, 0, 1, 0]);
    assert.deepEqual(b1[2], [0, 0, 0, 1, 0, 0]);

    const frames: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][] = [
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0],
      ],
    ];
    for (const scale of [0.25, 1, 12]) {
      for (const [ex, ey, ez] of frames) {
        const start: IAutoMovieBlendCrossJet = {
          point: AutoMovieGeometrySolidVector.scale(ex, 2 * scale),
          first: AutoMovieGeometrySolidVector.scale(ey, 3 * scale),
          second: AutoMovieGeometrySolidVector.scale(ez, -scale),
        };
        const end: IAutoMovieBlendCrossJet = {
          point: AutoMovieGeometrySolidVector.combine([
            [2 * scale, ex],
            [5 * scale, ey],
          ]),
          first: AutoMovieGeometrySolidVector.scale(ey, 2 * scale),
          second: AutoMovieGeometrySolidVector.scale(ez, scale),
        };
        const j0 = AutoMovieGeometrySolidBlend.jet(start, end, 0);
        const j1 = AutoMovieGeometrySolidBlend.jet(start, end, 1);
        const jm = AutoMovieGeometrySolidBlend.jet(start, end, 0.5);
        for (let i: number = 0; i < 3; ++i) {
          assert.ok(Math.abs(j0.point[i]! - start.point[i]!) <= 1e-12 * scale);
          assert.ok(Math.abs(j0.first[i]! - start.first[i]!) <= 1e-12 * scale);
          assert.ok(Math.abs(j0.second[i]! - start.second[i]!) <= 1e-12 * scale);
          assert.ok(Math.abs(j1.point[i]! - end.point[i]!) <= 1e-12 * scale);
          assert.ok(Math.abs(j1.first[i]! - end.first[i]!) <= 1e-12 * scale);
          assert.ok(Math.abs(j1.second[i]! - end.second[i]!) <= 1e-12 * scale);
          assert.ok(Number.isFinite(jm.point[i]!));
        }
      }
    }
  });

  test("verifies SolidChain.framed and SolidChain.surface across scales, orientations and refusals", (): void => {
    for (const scale of [0.5, 4]) {
      const unframed = makeCylindricalChain(
        `tube-${scale}`,
        3 * scale,
        10 * scale,
        true,
      );
      const framed = AutoMovieGeometrySolidChain.framed(unframed);
      assert.equal(framed.success, true);
      if (!framed.success) continue;
      // Already-carrying chain returns itself unchanged.
      const framedAgain = AutoMovieGeometrySolidChain.framed(framed.value);
      assert.equal(framedAgain.success && framedAgain.value === framed.value, true);

      const surfaceRes = AutoMovieGeometrySolidChain.surface(framed.value);
      assert.equal(surfaceRes.success, true);
      if (!surfaceRes.success) continue;
      const surface = surfaceRes.value;
      const pt = surface.point!(5 * scale, 0);
      assert.equal(pt.success, true);
      if (pt.success) {
        assert.ok(Math.abs(pt.value[0] - 3 * scale) <= 1e-6 * scale);
        assert.ok(Math.abs(pt.value[1] - 5 * scale) <= 1e-6 * scale);
      }
      const j = surface.jet(5 * scale, Math.PI / 2);
      assert.equal(j.success, true);
      const j1 = surface.jet1!(5 * scale, Math.PI / 2);
      assert.equal(j1.success, true);
      // Out-of-domain and NaN station refusals.
      assert.equal(surface.point!(-1, 0).success, false);
      assert.equal(surface.point!(Number.NaN, 0).success, false);
      assert.equal(surface.jet(Number.NaN, 0).success, false);
      assert.equal(surface.jet1!(Number.NaN, 0).success, false);

      // Explicit orientation preserved and flipped.
      const flipped = AutoMovieGeometrySolidChain.framed(
        makeCylindricalChain(`flipped-${scale}`, 3 * scale, 10 * scale, true, -1),
      );
      assert.equal(flipped.success, true);
      if (flipped.success) {
        const flippedSurface = AutoMovieGeometrySolidChain.surface(flipped.value);
        assert.equal(flippedSurface.success && flippedSurface.value.orientation === -1, true);
      }
    }

    // Refusal: unframed chain without carried jets cannot become a surface directly.
    const raw = makeCylindricalChain("raw", 2, 10, false);
    assert.equal(AutoMovieGeometrySolidChain.surface(raw).success, false);
    // Refusal: chain whose solid surface name mismatches.
    const mismatched: IAutoMovieLoftChain = {
      ...raw,
      orientation: 1,
      solid: {
        stations: [0, 10],
        surface: makeRotatedCylinderSurface(
          "other",
          2,
          [0, 10],
          [0, 1, 0],
          [1, 0, 0],
          [0, 0, 1],
          1,
        ),
      },
    };
    assert.equal(AutoMovieGeometrySolidChain.surface(mismatched).success, false);
  });

  test("verifies SolidBlendChain.strip and SolidBlendChain.of across scales, axes and refusals", (): void => {
    for (const scale of [0.5, 3]) {
      const count: number = 8;
      const r: number = 4 * scale;
      const span: number = 2 * scale;
      const columns: IAutoMovieSolidBlendChain.IStripColumns = Array.from(
        { length: count },
        (_: unknown, k: number) => {
          const phi: number = (2 * Math.PI * k) / count;
          const c: number = AutoMovieGeometryMath.cos(phi);
          const s: number = AutoMovieGeometryMath.sin(phi);
          return {
            start: {
              point: [r * c, 0, r * s],
              first: [0, span, 0],
              second: [0, 0, 0],
            },
            end: {
              point: [r * c, span, r * s],
              first: [0, span, 0],
              second: [0, 0, 0],
            },
          };
        },
      );
      const stripped = AutoMovieGeometrySolidBlendChain.strip(
        `strip-${scale}`,
        columns,
        [1, 0, 0],
      );
      assert.ok(stripped !== null);
      if (stripped !== null) {
        assert.ok(Math.abs(stripped.length - span) <= 1e-10 * scale);
        assert.equal(stripped.chain.layers.length, 2);
      }
      // Interior profile section adds a middle layer.
      const withInner = AutoMovieGeometrySolidBlendChain.strip(
        `strip-inner-${scale}`,
        columns,
        [1, 0, 0],
        [
          {
            t: 0.5,
            jets: columns.map((col) => [
              [col.start.point[0], 0.5 * span, col.start.point[2]],
              [0, span, 0],
              [0, 0, 0],
            ]),
          },
        ],
      );
      assert.ok(withInner !== null && withInner.chain.layers.length === 3);

      // Refusals on strip: unsupported count, zero chord, zero/NaN outward.
      assert.equal(AutoMovieGeometrySolidBlendChain.strip("empty", [], [1, 0, 0]), null);
      assert.equal(
        AutoMovieGeometrySolidBlendChain.strip("bad-count", columns.slice(0, 6), [1, 0, 0]),
        null,
      );
      assert.equal(
        AutoMovieGeometrySolidBlendChain.strip("zero-out", columns, [0, 0, 0]),
        null,
      );
      assert.equal(
        AutoMovieGeometrySolidBlendChain.strip("nan-out", columns, [Number.NaN, 0, 0]),
        null,
      );
    }

    // SolidBlendChain.of across unrelated scales and rotated 3D axes.
    const frames: readonly [
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
      AutoMovieVector3Tuple,
    ][] = [
      [
        [0, 1, 0],
        [1, 0, 0],
        [0, 0, -1],
      ],
      [
        [1, 0, 0],
        [0, 0, 1],
        [0, -1, 0],
      ],
    ];
    for (const scale of [0.5, 2]) {
      for (const [axisA, axisB, axisC] of frames) {
        const host = makeRotatedCylinderSurface(
          `host-${scale}`,
          20 * scale,
          [-40 * scale, 40 * scale],
          axisA,
          axisB,
          axisC,
          -1,
        );
        const part = makeRotatedCylinderSurface(
          `part-${scale}`,
          8 * scale,
          [0, 40 * scale],
          axisB,
          axisA,
          axisC,
          1,
        );
        const merged = AutoMovieGeometrySolidMerge.create({
          part,
          host: { type: "surface", surface: host },
          seed: { phi: 0, s: 20 * scale, y: 8 * scale, theta: 0 },
          count: 16,
          tolerance: 1e-6 * scale,
          grazing: 0.05,
          width: {
            host: () => 3 * scale,
            part: { type: "sampled", width: () => 3 * scale },
          },
        });
        assert.ok(merged.join !== null);
        if (merged.join === null) continue;
        const blend = AutoMovieGeometrySolidBlendChain.of(
          `blend-${scale}`,
          merged.join,
          16,
        );
        assert.ok(blend !== null);
        if (blend !== null) {
          assert.ok(blend.length > 0);
          assert.equal(blend.host.chart.length, 16);
          assert.equal(blend.part.chart.length, 16);
          assert.ok(
            AutoMovieGeometrySolidVector.norm(blend.curve[0]!) > 10 * scale,
          );
        }
        // Refusals on of: unsupported count (<8, non-multiple of 4, NaN).
        assert.equal(AutoMovieGeometrySolidBlendChain.of("bad4", merged.join, 4), null);
        assert.equal(AutoMovieGeometrySolidBlendChain.of("bad10", merged.join, 10), null);
        assert.equal(
          AutoMovieGeometrySolidBlendChain.of("badNaN", merged.join, Number.NaN),
          null,
        );
      }
    }
  });
});

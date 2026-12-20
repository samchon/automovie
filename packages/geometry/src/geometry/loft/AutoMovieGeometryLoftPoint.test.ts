import { AutoMovieGeometryLoftChain } from "./AutoMovieGeometryLoftChain";
import { AutoMovieGeometryLoftPoint } from "./AutoMovieGeometryLoftPoint";
import { AutoMovieGeometryViewLoft } from "./AutoMovieGeometryViewLoft";
import { AutoMovieGeometrySolidConstructionOperations } from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { ConstructionShapes } from "../../internal/test/engine/construction/ConstructionShapes";
import { requireGeometryValue as admitted } from "../../internal/test/engine/geometry/requireGeometryValue";
import { requireLoftSample } from "../../internal/test/engine/geometry/requireLoftSample";

const partConstructionViews = AutoMovieGeometrySolidConstructionOperations.partConstructionViews;

type V3 = [number, number, number];

test("loft stations and phases must be finite before reading solid callbacks or spline controls", (): void => {
  let calls: number = 0;
  const surface: IAutoMovieSolidSurface = {
    name: "plane", orientation: 1,
    jet(s: number, t: number): ReturnType<IAutoMovieSolidSurface["jet"]> {
      ++calls;
      return { success: true, value: {
        p: [s, t, 0], u: [1, 0, 0], v: [0, 1, 0],
        uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
      } };
    },
  };
  const spline: IAutoMovieLoftChain = {
    name: "column", order: 4, basis: "spline", rule: "polar", samples: 4,
    layers: [0, 10].map((y: number): IAutoMovieLoftChain.ILayer => ({
      y, coefficients: [1, 0, -1, 0, 0, 1, 0, -1], slopes: new Array<number>(8).fill(0),
    })),
  };
  const solid: IAutoMovieLoftChain = { ...spline, solid: { surface, stations: [0, 10] } };
  for (const chain of [solid, spline]) {
    const point: ReturnType<typeof AutoMovieGeometryLoftPoint.sampler> = AutoMovieGeometryLoftPoint.sampler(chain, 2);
    const phase: ReturnType<typeof AutoMovieGeometryLoftPoint.phaseSampler> = AutoMovieGeometryLoftPoint.phaseSampler(chain, 2);
    assert.ok(point.success && phase.success);
    for (const bad of [NaN, Infinity, -Infinity]) {
      assert.ok(!AutoMovieGeometryLoftPoint.sampler(chain, bad).success);
      assert.ok(!AutoMovieGeometryLoftPoint.phaseSampler(chain, bad).success);
      assert.ok(!AutoMovieGeometryLoftPoint.point(chain, 2, bad).success);
      assert.ok(!AutoMovieGeometryLoftChain.ring(chain, 2, [bad]).success);
      assert.ok(!point.value(bad).success);
      assert.ok(!phase.value(bad).success);
    }
  }
  assert.equal(calls, 0);
  const after: V3 = admitted(AutoMovieGeometryLoftPoint.point(solid, 2, -8));
  assert.equal(calls, 1);
  assert.ok(Object.is(after[0], 2) && Object.is(after[1], -8));
});

test("retained poles support finite chart samples but never fabricate a coefficient centroid", (): void => {
  const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(admitted(partConstructionViews(
    ConstructionShapes.ellipsoid("column", ConstructionShapes.DOWN, 0.02, 0.015, 0.05),
  )));
  const chain: IAutoMovieLoftChain | null = loft.chain;
  assert.ok(chain?.pole?.source && chain.opposite?.source);
  for (const s of [-50, 50]) {
    const placed: ReturnType<typeof AutoMovieGeometryLoftChain.placement> = AutoMovieGeometryLoftChain.placement(chain, s);
    assert.ok(!placed.success);
    assert.equal(placed.errors[0]!.path, "$input.station");
  }
  for (const s of [-50, -49, 0, 49, 50]) {
    const point: ReturnType<typeof AutoMovieGeometryLoftPoint.sampler> = AutoMovieGeometryLoftPoint.sampler(chain, s);
    const phase: ReturnType<typeof AutoMovieGeometryLoftPoint.phaseSampler> = AutoMovieGeometryLoftPoint.phaseSampler(chain, s);
    assert.ok(point.success && phase.success);
    assert.ok(!point.value(NaN).success && !phase.value(Infinity).success);
    // The axis points down -Z. Plane placement allows 1e-9 mm for frame arithmetic.
    assert.ok(Math.abs(admitted(point.value(0))[2] + s) <= 1e-9);
  }
});

describe("AutoMovieGeometryLoftPoint.point", (): void => {
  /**
   * `AutoMovieGeometryLoftPoint.point(chain, s, t)` reads a spline chain's point
   * exactly as the station's whole sampler
   * (`AutoMovieGeometryLoftPoint.sampler(chain, s)`) does, bit for bit.
   *
   * Fixture: made spline chains of order 16 over layers at 0, 40, 95, 150 and 200
   * mm, their numbers from a fixed linear congruential sequence: cubic (no
   * station curvatures, level layers), quintic (curvatures and moving planes with
   * their station derivatives), lifted on every layer with lift curvatures, and
   * lifted on odd layers only.
   *
   * Scenarios:
   *
   * 1. At 23 stations (the layers, between them and both ends) and 19 phases
   *    (negative, past a turn, on and between controls), read twice, every
   *    coordinate of `point` is `Object.is` the sampler's.
   * 2. The quintic chain with one control of layer 2 moved by 1e-9 mm reads a
   *    different point beside that layer.
   */
  test("`AutoMovieGeometryLoftPoint.point(chain, s, t)` reads a spline chain's point exactly as the station's whole sampler (`AutoMovieGeometryLoftPoint.sampler(chain, s)`) does, bit for bit", (): void => {
    function made(
      name: string,
      quintic: boolean,
      lift: "none" | "all" | "some",
    ): IAutoMovieLoftChain {
      const N: number = 16;
      let state: number = 12345 + name.length * 977;
      function next(): number {
        state = (state * 1103515245 + 12345) % 2147483648;
        return state / 2147483648;
      }
      function row(scale: number): number[] {
        return Array.from(
          { length: 2 * N },
          (): number => (next() - 0.5) * scale,
        );
      }
      function half(scale: number): number[] {
        return Array.from({ length: N }, (): number => (next() - 0.5) * scale);
      }
      function ring(radius: number): number[] {
        return Array.from({ length: 2 * N }, (_: unknown, k: number): number => {
          const phi: number = (2 * Math.PI * (k % N)) / N;
          return (
            (k < N ? radius * Math.cos(phi) : radius * Math.sin(phi)) +
            (next() - 0.5) * 2
          );
        });
      }
      function tilt(y: number): IAutoMovieLoftSectionFrame {
        const a: number = 0.1 * next();
        return {
          origin: [next(), y, next()],
          u: [Math.cos(a), Math.sin(a), 0],
          v: [0, 0, 1],
        };
      }
      function delta(scale: number): IAutoMovieLoftSectionFrame {
        return {
          origin: [(next() - 0.5) * scale, 1, (next() - 0.5) * scale],
          u: [(next() - 0.5) * scale, (next() - 0.5) * scale, 0],
          v: [0, 0, 0],
        };
      }
      const layers: IAutoMovieLoftChain.ILayer[] = [0, 40, 95, 150, 200].map(
        (y: number, i: number): IAutoMovieLoftChain.ILayer => {
          const lifted: boolean =
            lift === "all" || (lift === "some" && i % 2 === 1);
          return {
            y,
            coefficients: ring(40 + 5 * i),
            slopes: row(0.2),
            ...(quintic
              ? {
                  curvatures: row(0.01),
                  frame: tilt(y),
                  frameSlopes: delta(0.01),
                  frameCurvatures: delta(0.001),
                }
              : {}),
            ...(lifted
              ? {
                  lift: half(3),
                  liftSlopes: half(0.05),
                  ...(lift === "all" ? { liftCurvatures: half(0.002) } : {}),
                }
              : {}),
          };
        },
      );
      return {
        name,
        basis: "spline",
        order: N,
        rule: "polar",
        samples: N,
        layers,
      };
    }
    function same(a: V3, b: V3): boolean {
      return a.every((x: number, k: number): boolean => Object.is(x, b[k]));
    }
    const chains: IAutoMovieLoftChain[] = [
      made("cubic", false, "none"),
      made("quintic", true, "none"),
      made("lifted", true, "all"),
      made("partly lifted", false, "some"),
    ];
    const stations: number[] = Array.from(
      { length: 23 },
      (_: unknown, k: number): number => (k * 200) / 22,
    );
    const phases: number[] = [
      -1.3,
      -0.2,
      0,
      0.05,
      0.3927,
      0.7,
      1,
      1.5,
      2,
      2.5,
      Math.PI,
      3.5,
      4,
      4.5,
      5,
      5.5,
      6,
      2 * Math.PI,
      7.1,
    ];

    // 1.
    for (const chain of chains)
      for (const pass of ["fresh", "again"])
        for (const s of stations) {
          const whole: ReturnType<typeof AutoMovieGeometryLoftPoint.sampler> = AutoMovieGeometryLoftPoint.sampler(
            chain,
            s,
          );
          assert.ok(phases.every((t: number): boolean =>
              same(admitted(AutoMovieGeometryLoftPoint.point(chain, s, t)), requireLoftSample(whole, t)),
            ), `${chain.name} ${pass} ${s}`);
        }

    // 2.
    const original: IAutoMovieLoftChain = chains[1]!;
    const moved: IAutoMovieLoftChain = structuredClone(original);
    moved.layers[2]!.coefficients[5] = moved.layers[2]!.coefficients[5]! + 1e-9;
    const s: number = (moved.layers[2]!.y + moved.layers[3]!.y) / 2;
    const t: number = (2 * Math.PI * 5.5) / original.order;
    assert.ok(!same(
        admitted(AutoMovieGeometryLoftPoint.point(moved, s, t)),
        requireLoftSample(AutoMovieGeometryLoftPoint.sampler(original, s), t),
      ), "one control off");
  });
});

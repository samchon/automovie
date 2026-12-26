import * as AutoMovieGeometrySurfaceFrameOperations from "../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { AutoMovieGeometryViewAxis } from "../../geometry/surface/AutoMovieGeometryViewAxis";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryLoftJet } from "../../geometry/loft/AutoMovieGeometryLoftJet";
import { AutoMovieGeometryLoftPoint } from "../../geometry/loft/AutoMovieGeometryLoftPoint";

import { readMissingGeometryRefusal } from "../test/engine/geometry/readMissingGeometryRefusal";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { solidChainSurface } from "./solidChainSurface";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftRelief } from "../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieLoftSurfaceJet } from "../../geometry/loft/IAutoMovieLoftSurfaceJet";
import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";
import { AutoMovieGeometryViewAxisJet } from "../../geometry/surface/AutoMovieGeometryViewAxisJet";

const retain = AutoMovieGeometrySurfaceFrameOperations.retain;

/*
 * A straight spline tube along +y between two stations. Its section is the
 * periodic B-spline on a regular 16-gon of unit control points, in the
 * `[x_0..x_15, z_0..z_15]` layout; the stations ride the frame origin alone.
 */
function tube(lo: number, hi: number): IAutoMovieLoftChain {
  const count: number = 16;
  const phases: number[] = Array.from({ length: count }, (_: unknown, i: number): number => (2 * Math.PI * i) / count);
  const coefficients: number[] = [AutoMovieGeometryMath.cos, AutoMovieGeometryMath.sin].flatMap((read) => phases.map((phase) => read(phase)));
  return {
    name: "endpoint-tube",
    basis: "spline",
    order: count,
    rule: "polar",
    samples: count,
    orientation: 1,
    layers: [lo, hi].map(
      (station: number): IAutoMovieLoftChain.ILayer => ({
        y: station,
        coefficients,
        slopes: new Array<number>(coefficients.length).fill(0),
        curvatures: new Array<number>(coefficients.length).fill(0),
        frame: { origin: [0, station, 0], u: [1, 0, 0], v: [0, 0, 1] },
        frameSlopes: { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
        frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
      }),
    ),
  };
}

describe("solidChainSurface", () => {
  test("keeps exact declared ends and refuses exterior points and jets", () => {
    for (const [lo, hi] of [
      [0, 3 / 7],
      [-3 / 7, 0],
      [0, 1],
    ] satisfies [number, number][]) {
      const surface = requireGeometryValue(solidChainSurface(tube(lo, hi)));
      assert(surface.point !== undefined);
      assert.deepEqual(surface.domain, [lo, hi]);
      assert.equal(requireGeometryValue(surface.point(lo, 0))[1], lo);
      assert.equal(requireGeometryValue(surface.point(hi, 0))[1], hi);
      for (const share of [0.25, 0.5, 0.75]) {
        const station: number = lo + (hi - lo) * share;
        assert(Math.abs(requireGeometryValue(surface.point(station, 0))[1] - station) < 1e-12);
      }
      for (const outside of [lo - Number.EPSILON, hi + Number.EPSILON]) {
        assert.match(readMissingGeometryRefusal(surface.point(outside, 0)), /owned original domain/);
        assert.match(readMissingGeometryRefusal(surface.jet(outside, 0)), /owned original domain/);
      }
    }
  });

  test("caches repeated station preparation across phases for point and jet bit-identically", () => {
    const bump: IAutoMovieLoftRelief = {
      name: "bump",
      stations: { start: 0.1, end: 0.9 },
      phases: { start: 0.2, end: 2.2 },
      axis: [1, 0, 0],
      rows: 7,
      columns: 7,
      heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
        index === 24 ? 0.15 : 0,
      ),
    };
    const base: IAutoMovieLoftChain = { ...tube(0, 1), reliefs: [bump] };
    let reliefReads: number = 0;
    const counted: IAutoMovieLoftChain = { ...base };
    Object.defineProperty(counted, "reliefs", {
      enumerable: true,
      get: (): readonly IAutoMovieLoftRelief[] => {
        ++reliefReads;
        return base.reliefs!;
      },
    });
    const surface = requireGeometryValue(solidChainSurface(counted));
    assert(surface.point !== undefined);
    // Reset counter after solidChainSurface's own middle-station outward probe.
    reliefReads = 0;

    const phases: number[] = Array.from(
      { length: 8 },
      (_: unknown, k: number): number => (2 * Math.PI * k) / 8,
    );
    const stations: number[] = [0.5, 0.25, 0.5];
    for (const station of stations) {
      for (const phase of phases) {
        const cachedPoint = requireGeometryValue(surface.point(station, phase));
        const directPoint = requireGeometryValue(
          AutoMovieGeometryLoftPoint.point(base, station, phase),
        );
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Object.is(cachedPoint[k], directPoint[k]), `point[${k}]`);

        const cachedJet = requireGeometryValue(surface.jet(station, phase));
        const directJet = requireGeometryValue(
          AutoMovieGeometryLoftJet.at(base, station, phase),
        );
        const jetPairs: readonly [readonly number[], readonly number[]][] = [
          [cachedJet.p, directJet.p],
          [cachedJet.u, directJet.s],
          [cachedJet.v, directJet.t],
          [cachedJet.uu, directJet.ss],
          [cachedJet.uv, directJet.st],
          [cachedJet.vv, directJet.tt],
        ];
        for (const [actual, expected] of jetPairs)
          for (let k: number = 0; k < 3; ++k)
            assert.ok(Object.is(actual[k], expected[k]), `jet[${k}]`);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(
            Math.abs(cachedPoint[k]! - cachedJet.p[k]!) <= 1e-15,
            `point vs jet.p[${k}]`,
          );
      }
    }
    // Point and jet each prepare the two stations once. The return to 0.5 reads what is kept.
    assert.equal(reliefReads, 4);
    // The surface keeps its layers, its ends, its middle at 0.5 and one other station. The later ones
    // leave 0.5 in place and replace 0.25, so only 0.25 is prepared again.
    for (let k: number = 1; k <= 8; ++k) {
      const s: number = k / 10;
      requireGeometryValue(surface.point(s, 0));
      requireGeometryValue(surface.jet(s, 0));
    }
    const beforeReturn: number = reliefReads;
    requireGeometryValue(surface.point(0.5, 0));
    requireGeometryValue(surface.jet(0.5, 0));
    assert.equal(reliefReads, beforeReturn);
    requireGeometryValue(surface.point(0.25, 0));
    requireGeometryValue(surface.jet(0.25, 0));
    assert.equal(reliefReads, beforeReturn + 2);
  });

  test("interleaves both ends of unequal layer spans without repeating point, first or second jet work", (): void => {
    const actual: number[][] = [];
    const expected: number[][] = [];
    for (const [layers, stations] of [
      [[-20, 0, 20], [-12, -4, 4, 12]],
      [[-20, -10, 0, 6, 20], [-19, -11, -9, -1, 1, 5, 7, 18]],
    ] as const) {
      const axis: IAutoMovieViewAxis.IAxis = AutoMovieGeometryViewAxis.straight(
        [0, 0, 0], [1, 0, 0], [0, 0, 1],
      );
      const base: IAutoMovieLoftChain = tube(-20, 20);
      const chain: IAutoMovieLoftChain = {
        ...base,
        layers: layers.map((y: number): IAutoMovieLoftChain.ILayer => ({
          ...base.layers[0]!, y,
        })),
      };
      const direct: IAutoMovieLoftChain = retain(chain, axis);
      let order: 1 | 2 = 1;
      const calls: [number, number, number] = [0, 0, 0];
      const counted: IAutoMovieLoftChain = retain(chain, {
        at(s) {
          ++calls[0];
          return axis.at(s);
        },
        jet(s, parameter) {
          ++calls[order];
          return s === -17 ? null : axis.jet!(s, parameter);
        },
      });
      const first: IAutoMovieSolidSurface = requireGeometryValue(solidChainSurface(counted));
      const second: IAutoMovieSolidSurface = requireGeometryValue(solidChainSurface(counted));
      calls.fill(0);

      function check(surface: IAutoMovieSolidSurface, s: number, t: number): void {
        assert.deepEqual(surface.point!(s, t), AutoMovieGeometryLoftPoint.point(direct, s, t));
        const j: IAutoMovieLoftSurfaceJet = requireGeometryValue(AutoMovieGeometryLoftJet.at(direct, s, t));
        order = 1;
        assert.deepEqual(requireGeometryValue(surface.jet1!(s, t)), { p: j.p, u: j.s, v: j.t });
        order = 2;
        assert.deepEqual(requireGeometryValue(surface.jet(s, t)), {
          p: j.p, u: j.s, v: j.t, uu: j.ss, uv: j.st, vv: j.tt,
        });
      }
      for (let k: number = 0; k < 8; ++k)
        for (const s of stations)
          for (const surface of [first, second]) check(surface, s, (2 * Math.PI * k) / 8);
      actual.push([...calls]);
      const n: number = 2 * stations.length;
      expected.push([n, n, n]);

      // A rejected frame must leave both derivative readers at the earlier station.
      calls.fill(0);
      order = 1;
      assert.match(readMissingGeometryRefusal(first.jet1!(-17, 0)), /no analytic frame jet/);
      order = 2;
      assert.match(readMissingGeometryRefusal(first.jet(-17, 0)), /no analytic frame jet/);
      check(first, stations[0], -1);
      actual.push([...calls]);
      expected.push([0, 1, 1]);

      // Move the first approach only. The opposite approach and second reader stay live.
      calls.fill(0);
      check(first, -18, 0);
      check(first, stations[1], 0);
      check(second, stations[0], 0);
      check(first, stations[0], 0);
      actual.push([...calls]);
      expected.push([2, 2, 2]);

      calls.fill(0);
      for (const s of [0, -0, 0, -0]) check(first, s, 0);
      actual.push([...calls]);
      expected.push([1, 1, 1]);
    }
    assert.deepEqual(actual, expected);
  });

  test("requires a usable middle normal before accepting declared or inferred orientation", (): void => {
    // At phase zero the 16-control spline has a tangential speed of
    // 16 sin(pi/8) / (2 pi) times the radius, between 0.97 and 0.98.
    function swept(speed: number, radius: number, rotated: boolean): IAutoMovieLoftChain {
      const a: number = rotated ? Math.SQRT1_2 : 1;
      const b: number = rotated ? Math.SQRT1_2 : 0;
      function at(s: number): IAutoMovieLoftSectionFrame {
        return {
          origin: [-b * speed * s, a * speed * s, 0],
          u: [a, b, 0],
          v: [0, 0, 1],
        };
      }
      const raw: IAutoMovieLoftChain = tube(-1, 1);
      for (const layer of raw.layers)
        layer.coefficients = layer.coefficients.map((x: number): number => x * radius);
      return retain(raw, {
        at,
        jet: (s: number) => AutoMovieGeometryViewAxisJet.fixed(
          at(s), [-b * speed, a * speed, 0], [0, 0, 0],
        ),
      });
    }
    for (const magnitude of [Number.MIN_VALUE, 1, Number.MAX_VALUE])
      for (const sign of [-1, 1] as const) {
        const chain: IAutoMovieLoftChain = swept(sign * magnitude, 1, false);
        const declared: IAutoMovieSolidSurface = requireGeometryValue(solidChainSurface(chain));
        assert.equal(declared.orientation, 1);
        const inferred: IAutoMovieSolidSurface = requireGeometryValue(
          solidChainSurface({ ...chain, orientation: undefined }),
        );
        assert.equal(inferred.orientation, sign);
        assert.deepEqual(inferred.jet1!(0, 0), declared.jet1!(0, 0));
      }
    // A stationary centre collapses the plane. The next sweep overflows a
    // cross product component. The rotated sweep overflows only its norm.
    for (const chain of [
      swept(0, 1, false),
      swept(Number.MAX_VALUE, 2, false),
      swept(Number.MAX_VALUE, 1.25, true),
    ])
      for (const orientation of [undefined, 1, -1] as const)
        assert.equal(
          readMissingGeometryRefusal(solidChainSurface({ ...chain, orientation })),
          "The chain has no regular tangent plane at its middle station.",
        );
  });

  test("probes orientation once via axis.jet with zero axis.at calls and warms the middle D1 cache", (): void => {
    const baseAxis: IAutoMovieViewAxis.IAxis = AutoMovieGeometryViewAxis.straight(
      [0, 0, 0],
      [0, 1, 0],
      [1, 0, 0],
    );
    let atCalls: number = 0;
    let jetCalls: number = 0;
    const countedAxis: IAutoMovieViewAxis.IAxis = {
      at(station: number): ReturnType<IAutoMovieViewAxis.IAxis["at"]> {
        atCalls += 1;
        return baseAxis.at(station);
      },
      jet(
        station: number,
        parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
      ): ReturnType<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>> {
        jetCalls += 1;
        return baseAxis.jet!(station, parameter);
      },
    };
    const raw: IAutoMovieLoftChain = tube(0, 1);
    const { orientation: _omit, ...withoutOrientation } = raw;
    void _omit;
    const retained: IAutoMovieLoftChain = retain(withoutOrientation, countedAxis);
    // Reset counters after retain so solidChainSurface's own orientation probe cost is measured independently.
    atCalls = 0;
    jetCalls = 0;
    const surface = requireGeometryValue(solidChainSurface(retained));
    assert.equal(atCalls, 0);
    assert.equal(jetCalls, 1);
    assert.equal(surface.orientation, 1);
    const read1 = surface.jet1;
    assert.ok(read1 !== undefined);
    // Middle station (0.5) was warmed during orientation probe; reading phases at 0.5 needs 0 new axis.jet calls.
    requireGeometryValue(read1(0.5, 0.25));
    requireGeometryValue(read1(0.5, 1.5));
    assert.equal(atCalls, 0);
    assert.equal(jetCalls, 1);
  });
});

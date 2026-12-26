import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ConstructionNativeContinuation as Circles } from "../../internal/test/engine/construction/ConstructionNativeContinuation";
import { readGeometryRefusal } from "../../internal/test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../internal/test/engine/geometry/requireGeometryValue";
import { AutoMovieGeometryViewAxis } from "../surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryLoftViewFullSource } from "./AutoMovieGeometryLoftViewFullSource";

test("reads a held ring and its two physical derivatives in different section frames", () => {
  for (const size of [0.5, 4]) {
    const input = Circles.source("arc", 16, 24, 0, 1, size);
    for (const turned of [false, true]) {
      const axis = turned
        ? AutoMovieGeometryViewAxis.straight([0, 0, 0], [0, 1, 0], [1, 0, 0])
        : AutoMovieGeometryViewAxis.level(
            [{ station: 0, value: 0 }, { station: size, value: 2 * size }],
            [{ station: 0, value: 0 }, { station: size, value: -size }],
          );
      const view = requireGeometryValue(AutoMovieGeometryLoftViewFullSource.create({
        ...input, axis,
      }));
      const held = requireGeometryValue(view.pointAt(size));
      for (const s of [size, 0, size / 2, size]) {
        for (const t of [0.37, -0.71, Math.PI, 0]) {
          const expected = Circles.oracle(s, t, size);
          const world = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
            turned ? [z, x, y] : [x + 2 * y, y, z - y];
          const jet = requireGeometryValue(view.jet(s, t));
          const point = requireGeometryValue(view.point(s, t));
          if (s === size) assert.deepEqual(requireGeometryValue(held(t)), point);
          // The native polynomial-circle fixture bounds its polar fit by
          // 2e-8 at unit scale. Second station derivatives scale inversely.
          const budget = 2e-8 * Math.max(size, 1 / size);
          for (const [read, exact] of [
            [point, expected.p], [jet.p, expected.p], [jet.u, expected.s],
            [jet.v, expected.t], [jet.uu, expected.ss], [jet.uv, expected.st],
            [jet.vv, expected.tt],
          ] as const) {
            const target = world(exact);
            for (const [k, value] of read.entries())
              assert.ok(nclose(value, target[k]!, budget), JSON.stringify({ read, target, s, t }));
          }
        }
      }
      const bare = requireGeometryValue(AutoMovieGeometryLoftViewFullSource.create({
        ...input, axis: { at: axis.at },
      }));
      assert.deepEqual(bare.point(size, 0), view.point(size, 0));
      assert.match(readGeometryRefusal(bare.jet(size, 0)), /axis2/);
      for (const s of [-size, 2 * size])
        for (const refusal of [view.pointAt(s), view.point(s, 0), view.jet(s, 0)])
          assert.match(readGeometryRefusal(refusal), /station|domain|finite/i);
    }
  }
});

test("prepares each distinct station of a declared grid once per reader for shuffled rings and jets", () => {
  const readings: number[][] = [];
  const expected: number[][] = [];
  for (const count of [3, 13, 26]) {
    const input = Circles.source("round", 16, 24);
    const stations = Array.from({ length: count }, (_, i) => (count - i) / count);
    let at = 0;
    let jets = 0;
    const create = () => requireGeometryValue(AutoMovieGeometryLoftViewFullSource.create({
      ...input,
      // A reader keeps the stations that are declared, and of the others one section at a time.
      stations: [0, ...stations].sort((a, b) => a - b),
      axis: {
        at(s) {
          ++at;
          return input.axis.at(s);
        },
        jet(s, parameter) {
          ++jets;
          return input.axis.jet!(s, parameter);
        },
      },
    }));
    const left = create();
    const right = create();
    for (const order of [stations, [...stations].reverse(), stations]) {
      assert.match(readGeometryRefusal(left.jet(-1, 0)), /domain/);
      for (const [index, s] of order.entries()) {
        const t = index / count;
        const oracle = Circles.oracle(s, t, 1);
        for (const reader of [right, left]) {
          const point = requireGeometryValue(reader.point(s, t));
          const jet = requireGeometryValue(reader.jet(s, t));
          for (const [i, value] of point.entries()) {
            assert.ok(nclose(value, oracle.p[i]!, 2e-8));
            assert.ok(nclose(jet.vv[i]!, oracle.tt[i]!, 2e-8));
          }
        }
      }
    }
    readings.push([count, at, jets]);
    expected.push([count, 2 * count, 2 * count]);
  }
  assert.deepEqual(readings, expected);
});

test("separates a declared grid from one active off-grid section per capability", () => {
  const differences: number[][] = [];
  for (const count of [3, 13, 26]) {
    const input = Circles.source("tube", 16, 24);
    const stations = Array.from({ length: count }, (_, i) => (count - i) / count);
    for (const declared of [true, false]) {
      const grid = declared ? [0, ...stations].sort((a, b) => a - b) : input.stations;
      let points = 0;
      let jets = 0;
      const create = () => requireGeometryValue(AutoMovieGeometryLoftViewFullSource.create({
        ...input, stations: grid,
        axis: {
          at(s) {
            ++points;
            return input.axis.at(s);
          },
          jet(s, parameter) {
            ++jets;
            return input.axis.jet!(s, parameter);
          },
        },
      }));
      const readers = [create(), create()];
      const prepared = new Set<number>();
      let transient: number | undefined;
      let cost = 0;
      for (const order of [stations, [...stations].reverse(), stations]) {
        for (const [index, s] of order.entries()) {
          if (grid.includes(s)) {
            if (!prepared.has(s)) ++cost;
            prepared.add(s);
          } else if (transient !== s) {
            ++cost;
            transient = s;
          }
          for (const t of [index / count, -1, 0]) {
            const expected = Circles.oracle(s, t, 1);
            for (const reader of readers) {
              const point = requireGeometryValue(reader.point(s, t));
              const jet = requireGeometryValue(reader.jet(s, t));
              for (const [i, value] of point.entries()) {
                assert.ok(nclose(value, expected.p[i]!, 2e-8));
                assert.ok(nclose(jet.vv[i]!, expected.tt[i]!, 2e-8));
              }
            }
          }
        }
      }
      if (declared) assert.equal(cost, count);
      if (points !== 2 * cost || jets !== 2 * cost)
        differences.push([count, Number(declared), points, jets, 2 * cost]);
    }
  }
  assert.deepEqual(differences, []);
});

test("keeps signed station keys, valid preparation and edited readers independent", () => {
  const input = Circles.source("arc", 16, 24);
  const calls: number[] = [];
  function create(offset: number) {
    return requireGeometryValue(AutoMovieGeometryLoftViewFullSource.create({
      ...input,
      axis: {
        at(s) {
          calls.push(s);
          const frame = input.axis.at(s);
          frame.origin[0] += offset + (Object.is(s, -0) ? 1 : 0);
          return frame;
        },
      },
    }));
  }
  const first = create(0);
  const second = create(4);
  const a = requireGeometryValue(first.point(0, 0));
  const b = requireGeometryValue(first.point(-0, 0));
  const c = requireGeometryValue(second.point(0, 0));
  assert.equal(b[0] - a[0], 1);
  assert.equal(c[0] - a[0], 4);
  assert.ok(!first.point(-2, 1).success);
  assert.deepEqual(requireGeometryValue(first.point(-0, 0)), b);
  assert.deepEqual(requireGeometryValue(first.point(0, 0)), a);
  assert.deepEqual(calls, [0, -0, 0]);
});

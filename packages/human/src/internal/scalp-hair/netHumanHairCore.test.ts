import { humanHairAxisFactor } from "./humanHairAxisFactor";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { prepareHumanHairHem } from "./prepareHumanHairHem";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { chartHumanHairCore } from "./chartHumanHairCore";
import { netHumanHairCore } from "./netHumanHairCore";

test("the net of a ball is closed, lies on it and faces out", (): void => {
  const size: number = 20;
  const middle: number = 9.3;
  const radius: number = 6;
  // The field falls by one for each cell away from the middle.
  const field: Float32Array = Float32Array.from({ length: size * size * size }, (_: unknown, i: number): number =>
    Math.max(0, 10 - AutoMovieGeometryMath.hypot(i % size - middle, Math.floor(i / size) % size - middle, Math.floor(i / (size * size)) - middle)));
  const { points, cells, peaks, indices }: ReturnType<typeof netHumanHairCore> =
    netHumanHairCore(field, [size, size, size], 10 - radius);
  assert.equal(points.length, 3 * cells.length);
  const far = (i: number): number[] => [0, 1, 2].map((axis: number): number => points[3 * i + axis]! - middle);
  cells.forEach((cell: number, i: number): void => {
    // The mean of the crossings of one cell lies under the ball by less than the sag over its diagonal.
    const sag: number = 3 / (8 * radius);
    const away: number = Math.sqrt(far(i).reduce((sum, value) => sum + value * value, 0));
    assert.ok(away < radius + 1e-3 && away > radius - 2 * sag, `${away}`);
    assert.ok(peaks[i]! >= 10 - radius && field[cell]! === peaks[i]!);
  });
  const edges: Map<string, number> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c]: number[][] = [0, 1, 2].map((k: number): number[] => far(indices[i + k]!));
    const u: number[] = b!.map((value: number, k: number): number => value - a![k]!);
    const v: number[] = c!.map((value: number, k: number): number => value - a![k]!);
    const out: number = (u[1]! * v[2]! - u[2]! * v[1]!) * a![0]! + (u[2]! * v[0]! - u[0]! * v[2]!) * a![1]! +
      (u[0]! * v[1]! - u[1]! * v[0]!) * a![2]!;
    assert.ok(out > 0, `triangle ${i / 3}`);
    for (let k: number = 0; k < 3; ++k) {
      const edge: string = `${indices[i + k]!}>${indices[i + (k + 1) % 3]!}`;
      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    }
  }
  // Every edge runs once each way.
  for (const [edge, count] of edges) {
    assert.equal(count, 1);
    assert.equal(edges.get(edge.split(">").reverse().join(">")), 1);
  }
});

test("the chart of a core runs once around the head and down without a step", (): void => {
  // From behind on the left, around the front, to behind on the right.
  const around: number[] = Array.from({ length: 101 }, (_: unknown, i: number): number => {
    const turn: number = (i / 100 - 0.5) * 2 * Math.PI * 0.999;
    return chartHumanHairCore(0.1 * AutoMovieGeometryMath.cos(turn), 0.02, 0.1 * AutoMovieGeometryMath.sin(turn))[0];
  });
  around.slice(1).forEach((u: number, i: number): void => assert.ok(u > around[i]!));
  assert.ok(around[0]! < 0.01 && around[100]! > 0.99);
  const [above, below]: number[] = [1e-9, -1e-9].map((y: number): number => chartHumanHairCore(0.1, y, 0)[1]);
  assert.ok(Math.abs(above! - below!) < 1e-6);
});

test("Factor hair grid weights and stop hem searches at the current level", (): void => {
  for (const count of [8, 16]) {
    let writes: number = 0;
    for (let vertex: number = 0; vertex < count; ++vertex) {
      const factors = new Float64Array(33);
      const axis = new Proxy(factors, {
        set(target, key, value): boolean {
          ++writes;
          return Reflect.set(target, key, value);
        },
      });
      let total: number = 0;
      let sum: number = 0;
      let directTotal: number = 0;
      let directSum: number = 0;
      for (let z: number = 0; z < 11; ++z)
        for (let y: number = 0; y < 11; ++y)
          for (let x: number = 0; x < 11; ++x) {
            const a: number = (x - 5.25) * 0.0035 * 0.6;
            const b: number = (y - 4.75) * 0.0035 * 0.64;
            const c: number = (z - 5) * 0.0035 * 0.48;
            const out: number = a + b + c;
            if (Math.abs(out) > 0.015) continue;
            const density: number = 1 + (x + 2 * y + vertex) % 7;
            const weight: number = density * humanHairAxisFactor(axis, x, a, 0.005) *
              humanHairAxisFactor(axis, 11 + y, b, 0.005) * humanHairAxisFactor(axis, 22 + z, c, 0.005);
            const direct: number = density * AutoMovieGeometryMath.exp(out / 0.005);
            assert.ok(Math.abs(weight - direct) < direct * 1e-13);
            total += weight;
            sum += weight * out;
            directTotal += direct;
            directSum += direct * out;
          }
      assert.ok(Math.abs(sum / total - directSum / directTotal) < 2e-14);
    }
    assert.equal(writes, 33 * count);
    let reads: number = 0;
    const places = Array.from({ length: count }, (_, i): AutoMovieVector3Tuple => {
      const point: AutoMovieVector3Tuple = [0, -0.3 + 0.01 * (count - i), 0];
      return new Proxy(point, {
        get(target, key) {
          if (key === "1") ++reads;
          return Reflect.get(target, key);
        },
      });
    });
    const hem = prepareHumanHairHem(places);
    reads = 0;
    const values = places.map((_, i) => hem(i, 0, 0.3));
    assert.ok(reads <= 3 * count, String(reads));
    const low = places[count - 1]!;
    for (let i: number = 0; i < count; ++i)
      assert.equal(values[i], prepareHumanHairHem([low, places[i]!])(1, 0, 0.3));
  }
});
